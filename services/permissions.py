from rest_framework import permissions


class IsCustomer(permissions.BasePermission):
    """Only users with a Customer profile can access."""
    message = "Only customers can perform this action."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return getattr(request.user, "is_customer", False)


class IsDesigner(permissions.BasePermission):
    """Only users with a Designer profile can access."""
    message = "Only designers can perform this action."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return getattr(request.user, "is_designer", False)


class IsVendor(permissions.BasePermission):
    """Only users with a Vendor profile can access."""
    message = "Only vendors can perform this action."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return getattr(request.user, "is_vendor", False)
