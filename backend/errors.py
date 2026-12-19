"""Application errors mapped to a consistent HTTP error contract."""
class AppError(Exception):
    def __init__(self, code: str, message: str, status_code: int = 400):
        super().__init__(message)
        self.code, self.message, self.status_code = code, message, status_code

class NotFound(AppError):
    def __init__(self, message="Resource not found"):
        super().__init__("NOT_FOUND", message, 404)
class Forbidden(AppError):
    def __init__(self, message="You do not have permission to perform this action"):
        super().__init__("FORBIDDEN", message, 403)
class Conflict(AppError):
    def __init__(self, code, message): super().__init__(code, message, 409)
class Unauthorized(AppError):
    def __init__(self, message="Missing or invalid access token"):
        super().__init__("UNAUTHORIZED", message, 401)
