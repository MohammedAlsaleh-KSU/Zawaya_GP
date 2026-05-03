from django.contrib import admin
from .models import DesignRequest, Proposal


class DesignRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'customer', 'budget', 'status', 'created_at')
    list_filter = ('status', 'created_at') 

class ProposalAdmin(admin.ModelAdmin):
    list_display = (
        'id', 'request', 'designer', 'price', 'contact_email', 'status', 'created_at',
    )

admin.site.register(DesignRequest, DesignRequestAdmin)
admin.site.register(Proposal, ProposalAdmin)