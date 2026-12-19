"""Cognito access-token verification. Requires PyJWT[crypto]."""
import logging
import os
from functools import lru_cache
if __package__.startswith('backend.'):
    from backend.errors import Unauthorized
else:
    from errors import Unauthorized

logger = logging.getLogger(__name__)

@lru_cache(maxsize=4)
def _jwks_client(region, pool_id):
    from jwt import PyJWKClient
    return PyJWKClient(f'https://cognito-idp.{region}.amazonaws.com/{pool_id}/.well-known/jwks.json')

def verify_access_token(token):
    try:
        import jwt
        region=os.environ['AWS_REGION']; pool=os.environ['COGNITO_USER_POOL_ID']; client_id=os.environ['COGNITO_APP_CLIENT_ID']
        issuer=f'https://cognito-idp.{region}.amazonaws.com/{pool}'
        key=_jwks_client(region,pool).get_signing_key_from_jwt(token).key
        claims=jwt.decode(token,key,algorithms=['RS256'],issuer=issuer,options={'verify_aud':False},leeway=30)
        if claims.get('token_use')!='access' or claims.get('client_id')!=client_id or not claims.get('sub'):
            raise ValueError('Token is not a valid access token for this app client')
        return claims
    except Exception as exc:
        exception_class = type(exc).__name__
        if isinstance(exc, KeyError):
            category = 'configuration'
        elif exception_class.startswith('PyJWKClient') or isinstance(exc, (TimeoutError, ConnectionError, OSError)):
            category = 'jwks_retrieval'
        elif exception_class == 'ExpiredSignatureError':
            category = 'expired_token'
        elif exception_class == 'InvalidSignatureError':
            category = 'signature_verification'
        elif exception_class == 'InvalidIssuerError':
            category = 'issuer_validation'
        elif isinstance(exc, ValueError):
            category = 'claim_validation'
        else:
            category = 'token_verification'
        logger.warning(
            'access_token_verification_failed exception_class=%s category=%s',
            exception_class,
            category,
        )
        raise Unauthorized() from exc
