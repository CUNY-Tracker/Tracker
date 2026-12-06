# ---------- Backend (Express API) on EC2 ----------

variable "turso_database_url" {
  type      = string
  sensitive = true
}

variable "turso_auth_token" {
  type      = string
  sensitive = true
}

variable "session_secret" {
  type      = string
  sensitive = true
}

data "aws_ami" "amazon_linux" {
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "name"
    values = ["al2023-ami-2023.*-x86_64"]
  }
}

resource "aws_security_group" "api" {
  name        = "tracker-api-sg"
  description = "Allow traffic to the Express API"

  ingress {
    from_port   = 5001
    to_port     = 5001
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_instance" "api" {
  ami                         = data.aws_ami.amazon_linux.id
  instance_type               = "t3.micro"
  vpc_security_group_ids      = [aws_security_group.api.id]
  associate_public_ip_address = true
  user_data_replace_on_change = true

  user_data = <<-EOT
    #!/bin/bash
    set -e
    curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
    dnf install -y nodejs git
    git clone https://github.com/CUNY-Tracker/tracker.git /opt/tracker
    cd /opt/tracker/backend
    npm ci --omit=dev
    cat > .env <<'ENV'
    TURSO_DATABASE_URL=${var.turso_database_url}
    TURSO_AUTH_TOKEN=${var.turso_auth_token}
    SESSION_SECRET=${var.session_secret}
    PORT=5001
    ENV
    cat > /etc/systemd/system/tracker-api.service <<'SVC'
    [Unit]
    Description=Tracker Express API
    After=network.target
    [Service]
    WorkingDirectory=/opt/tracker/backend
    ExecStart=/usr/bin/node ./bin/www
    Restart=always
    [Install]
    WantedBy=multi-user.target
    SVC
    systemctl daemon-reload
    systemctl enable --now tracker-api
  EOT

  tags = {
    Name = "tracker-api"
  }
}

output "api_url" {
  value = "http://${aws_instance.api.public_dns}:5001"
}