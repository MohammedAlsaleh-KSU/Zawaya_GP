from django.contrib import admin, messages
from django.utils.html import format_html

from .models import (
    DesignRequest,
    Proposal,
    FurnitureItem,
    TileProduct,
    Theme,
    RoomType,
)


class ProposalInline(admin.TabularInline):
    model = Proposal
    extra = 0
    show_change_link = True
    readonly_fields = ('created_at',)
    fields = (
        'designer', 'price', 'expected_time', 'status',
        'contact_phone', 'contact_email', 'message', 'created_at',
    )


@admin.register(DesignRequest)
class DesignRequestAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'status_badge',
        'customer_link',
        'assigned_designer',
        'budget',
        'has_dispute_message',
        'created_at',
    )
    list_filter = ('status', 'created_at')
    search_fields = (
        'description',
        'dispute_message',
        'customer__user__username',
        'customer__user__email',
        'proposals__designer__user__username',
    )
    list_per_page = 25
    date_hierarchy = 'created_at'
    readonly_fields = ('created_at', 'customer', 'sketch_preview')
    inlines = [ProposalInline]
    actions = [
        'resolve_dispute_resume_work',
        'mark_completed',
        'mark_disputed',
    ]

    @admin.display(description='Status', ordering='status')
    def status_badge(self, obj):
        colors = {
            'open': '#0ea5e9',
            'in_progress': '#d97706',
            'delivered': '#7c3aed',
            'completed': '#059669',
            'disputed': '#dc2626',
        }
        color = colors.get(obj.status, '#64748b')
        label = obj.get_status_display()
        return format_html(
            '<span style="padding:2px 8px;border-radius:4px;font-weight:600;'
            'color:#fff;background:{};">{}</span>',
            color,
            label,
        )

    @admin.display(description='Customer')
    def customer_link(self, obj):
        user = obj.customer.user
        return format_html(
            '<strong>{}</strong><br><span style="color:#64748b;">{}</span>',
            user.username,
            user.email,
        )

    @admin.display(description='Designer')
    def assigned_designer(self, obj):
        proposal = obj.proposals.filter(status='accepted').select_related(
            'designer__user',
        ).first()
        if not proposal:
            return '—'
        user = proposal.designer.user
        return f'{user.username} ({user.email})'

    @admin.display(description='Dispute', boolean=True)
    def has_dispute_message(self, obj):
        return bool((obj.dispute_message or '').strip())

    @admin.display(description='Sketch')
    def sketch_preview(self, obj):
        if not obj.sketch_image:
            return '—'
        return format_html(
            '<img src="{}" style="max-height:200px;border-radius:4px;" />',
            obj.sketch_image.url,
        )

    def get_fieldsets(self, request, obj=None):
        main = (
            None,
            {
                'fields': (
                    'customer',
                    'status',
                    'budget',
                    'description',
                    'sketch_image',
                    'sketch_preview',
                    'created_at',
                ),
            },
        )
        if obj and obj.status == 'disputed':
            return (
                main,
                (
                    'Dispute — requires admin review',
                    {
                        'fields': ('dispute_message',),
                        'description': (
                            'Message submitted by the customer or designer. '
                            'Update status after you review (e.g. resume work or complete).'
                        ),
                    },
                ),
            )
        return (
            main,
            (
                'Dispute (if any)',
                {
                    'fields': ('dispute_message',),
                    'classes': ('collapse',),
                },
            ),
        )

    @admin.action(description='Resolve dispute → resume in progress')
    def resolve_dispute_resume_work(self, request, queryset):
        updated = queryset.filter(status='disputed').update(status='in_progress')
        if updated:
            self.message_user(
                request,
                f'{updated} project(s) moved back to In progress.',
                messages.SUCCESS,
            )
        else:
            self.message_user(
                request,
                'No disputed projects were selected.',
                messages.WARNING,
            )

    @admin.action(description='Mark selected as completed')
    def mark_completed(self, request, queryset):
        updated = queryset.exclude(status='completed').update(status='completed')
        self.message_user(
            request,
            f'{updated} project(s) marked as completed.',
            messages.SUCCESS,
        )

    @admin.action(description='Mark selected as disputed (manual)')
    def mark_disputed(self, request, queryset):
        updated = queryset.exclude(status='disputed').update(status='disputed')
        self.message_user(
            request,
            f'{updated} project(s) marked as disputed.',
            messages.SUCCESS,
        )


@admin.register(Proposal)
class ProposalAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'request',
        'designer_user',
        'price',
        'status',
        'contact_email',
        'created_at',
    )
    list_filter = ('status', 'created_at')
    search_fields = (
        'designer__user__username',
        'designer__user__email',
        'contact_email',
        'contact_phone',
        'request__description',
    )
    readonly_fields = ('created_at',)
    raw_id_fields = ('request', 'designer')

    @admin.display(description='Designer')
    def designer_user(self, obj):
        return obj.designer.user.username


@admin.register(FurnitureItem)
class FurnitureItemAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'price', 'vendor')
    list_filter = ('category',)
    search_fields = ('name', 'category')
    filter_horizontal = ('themes', 'room_types')


@admin.register(TileProduct)
class TileProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'supplier', 'category', 'color', 'price', 'vendor', 'created_at')
    list_filter = ('category', 'created_at')
    search_fields = ('name', 'supplier', 'category', 'color')
    readonly_fields = ('created_at',)


@admin.register(Theme)
class ThemeAdmin(admin.ModelAdmin):
    search_fields = ('name',)


@admin.register(RoomType)
class RoomTypeAdmin(admin.ModelAdmin):
    search_fields = ('name',)
