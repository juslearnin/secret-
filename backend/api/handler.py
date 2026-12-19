"""AWS Lambda handler for the documented 12-endpoint HTTP API."""
import base64
import json
import logging
import os
import re
from urllib.parse import unquote
if __package__.startswith("backend."):
    from backend.auth.cognito import verify_access_token
    from backend.errors import AppError, Unauthorized
    from backend.services.application import SecretSantaService
else:
    from auth.cognito import verify_access_token
    from errors import AppError, Unauthorized
    from services.application import SecretSantaService

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

_service = None


def service():
    global _service
    if _service is None:
        if __package__.startswith("backend."):
            from backend.repositories.dynamodb import DynamoRepository
        else:
            from repositories.dynamodb import DynamoRepository
        _service = SecretSantaService(DynamoRepository())
    return _service


def _allowed_origin(event=None):
    raw = os.getenv('CORS_ORIGIN', '*')
    origins = [o.strip() for o in raw.split(',') if o.strip()]
    if not origins or '*' in origins:
        return '*'
    if event:
        headers = {k.lower(): v for k, v in (event.get('headers') or {}).items()}
        req_origin = headers.get('origin', '')
        if req_origin in origins:
            return req_origin
    return origins[0]


def _response(status, body, event=None):
    headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': _allowed_origin(event),
        'Access-Control-Allow-Headers': 'Authorization,Content-Type',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
        'Vary': 'Origin',
    }
    return {
        'statusCode': status,
        'headers': headers,
        'body': '' if status == 204 else json.dumps(body, default=str),
    }


def _body(event):
    raw = event.get('body') or '{}'
    if event.get('isBase64Encoded'):
        raw = base64.b64decode(raw).decode()
    try:
        value = json.loads(raw)
    except Exception:
        raise AppError('INVALID_JSON', 'Request body must be valid JSON', 400)
    if not isinstance(value, dict):
        raise AppError('INVALID_JSON', 'Request body must be a JSON object', 400)
    return value


def _normalize_path(event):
    path = event.get('rawPath') or event.get('path') or '/'
    stage = (event.get('requestContext') or {}).get('stage')
    if stage and stage != '$default':
        prefix = f'/{stage}'
        if path == prefix:
            path = '/'
        elif path.startswith(prefix + '/'):
            path = path[len(prefix):]
    if path == '/v1':
        path = '/'
    elif path.startswith('/v1/'):
        path = path[3:]
    return path.rstrip('/') or '/'


def lambda_handler(event, context):
    method = (event.get('requestContext', {}).get('http', {}).get('method') or event.get('httpMethod') or 'GET').upper()
    if method == 'OPTIONS':
        return _response(204, {}, event)
    path = _normalize_path(event)
    try:
        headers = {k.lower(): v for k, v in (event.get('headers') or {}).items()}
        auth = headers.get('authorization', '')
        if not auth.startswith('Bearer '):
            raise Unauthorized()
        claims = verify_access_token(auth[7:])
        uid = claims['sub']
        body = _body(event) if method in ('POST', 'PUT', 'PATCH') else {}
        if method == 'GET' and not body:
            qs = event.get('queryStringParameters') or {}
            if qs:
                body = qs

        svc = service()
        result = None
        status = 200
        if method == 'POST' and path == '/auth/profile':
            result = svc.profile(uid, body)
            status = 201
        elif method == 'POST' and path == '/groups':
            result = svc.create_group(uid, body)
            status = 201
        elif method == 'GET' and path == '/groups':
            result = svc.list_groups(uid)
        elif method == 'GET' and path == '/groups/lookup':
            result = svc.lookup_group_by_invite(uid, body)
        else:
            match = re.fullmatch(
                r'/groups/([^/]+)(?:/(join|leave|settings|wishlist|restrictions|draw|assignment|dropout))?',
                path,
            )
            if not match:
                raise AppError('ROUTE_NOT_FOUND', 'API endpoint not found', 404)
            gid, action = unquote(match.group(1)), match.group(2)
            if action is None and method == 'GET':
                result = svc.group_details(gid, uid)
            elif action == 'join' and method == 'POST':
                result = svc.join_group(gid, uid, body)
            elif action == 'leave' and method == 'POST':
                result = svc.leave_group(gid, uid)
            elif action == 'settings' and method == 'PUT':
                result = svc.update_settings(gid, uid, body)
            elif action == 'wishlist' and method == 'PUT':
                result = svc.update_wishlist(gid, uid, body)
            elif action == 'restrictions' and method == 'PUT':
                result = svc.update_restrictions(gid, uid, body)
            elif action == 'draw' and method == 'POST':
                result = svc.draw(gid, uid)
            elif action == 'assignment' and method == 'GET':
                result = svc.reveal(gid, uid)
            elif action == 'dropout' and method == 'POST':
                result = svc.dropout(gid, uid, body)
            else:
                raise AppError('METHOD_NOT_ALLOWED', 'Method not allowed for this endpoint', 405)
        return _response(status, {'success': True, **result}, event)
    except AppError as exc:
        logger.info('request_error method=%s status=%s code=%s', method, exc.status_code, exc.code)
        return _response(exc.status_code, {'success': False, 'error': {'code': exc.code, 'message': exc.message}}, event)
    except Exception as exc:
        # Log only the exception type; never leak stack traces, tokens, or assignment data.
        logger.error('unhandled_error method=%s exc_type=%s', method, type(exc).__name__)
        return _response(500, {'success': False, 'error': {'code': 'INTERNAL_ERROR', 'message': 'An unexpected error occurred'}}, event)
