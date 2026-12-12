from rest_framework.permissions import BasePermission

class IsAdminUserCustom(BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        # Un admin est simplement un utilisateur ayant le rôle "admin"
        return request.user.roles.filter(type__iexact="admin").exists()


class HasPermissionCode(BasePermission):
    code = None

    def __init__(self, code=None):
        if code is not None:
            self.code = code

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not getattr(user, "is_authenticated", False):
            return False

        if getattr(user, "is_superuser", False) or getattr(user, "is_staff", False):
            return True

        code = (self.code or "").strip()
        if not code:
            return False

        roles = getattr(user, "roles", None)
        if roles is None:
            return False

        role_ids = list(roles.values_list("id", flat=True))
        if not role_ids:
            return False

        from api.models import RolePermission

        return RolePermission.objects.filter(
            role_id__in=role_ids,
            permission__code=code,
        ).exists()


class HasAnyRole(BasePermission):
    allowed_roles = ()

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not getattr(user, "is_authenticated", False):
            return False

        if getattr(user, "is_superuser", False) or getattr(user, "is_staff", False):
            return True

        roles = getattr(user, "roles", None)
        if roles is None:
            return False

        allowed = tuple(r.lower() for r in (self.allowed_roles or ()))
        if not allowed:
            return False

        if roles.filter(type__in=allowed).exists():
            return True

        for role in allowed:
            if roles.filter(type__iexact=role).exists():
                return True

        return False


class IsRbacManager(HasAnyRole):
    allowed_roles = ("admin", "bureau", "moderateur", "president")
