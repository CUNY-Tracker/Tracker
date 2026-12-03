
import { CognitoJwtVerifier } from 'aws-jwt-verify';

const verifier = CognitoJwtVerifier.create({
  userPoolId: 'us-east-2_0pRCSPATd',
  tokenUse: 'access',
  clientId: '1oebpjnmm9vbk0ieni45fk11fu',
});

// Verify that the user is authenticated through Cognito
const requireAuth = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Please log in to access Trackers.',
    });
  }

  const token = authorization.slice(7);

  try {
    const payload = await verifier.verify(token);

    req.user = {
      id: payload.sub,
      groups: payload['cognito:groups'] || [],
    };

    next();
  } catch (error) {
    return res.status(401).json({
      error: 'Invalid or expired authentication token.',
    });
  }
};

export default requireAuth;
