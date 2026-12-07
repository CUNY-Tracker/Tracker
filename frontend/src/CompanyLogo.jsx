import { useState } from "react";

// Get "company.com" from a link like "https://www.company.com/careers"
const getDomain = (link) => {
  try {
    const host = new URL(link).hostname.replace(/^www\d*\./, "");
    return host.split(".").slice(-2).join(".");
  } catch {
    return null;
  }
};

export default function CompanyLogo({ company, link, className }) {
  const [failed, setFailed] = useState(false);
  const domain = getDomain(link);
  const letter = (company || "?").charAt(0).toUpperCase();

  if (!domain || failed) {
    return <div className={className} aria-hidden="true">{letter}</div>;
  }

  return (
    <div className={className} aria-hidden="true">
      <img
        src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`}
        alt=""
        width="30"
        height="30"
        style={{ borderRadius: 6 }}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
