from datetime import datetime, timedelta

from django.db import transaction
from django.db.models import Avg, Count, Q
from django.shortcuts import render
from django.utils import timezone
from rest_framework import viewsets, generics
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser

from accounts.permissions import IsRbacManager, HasPermissionCode
from .models import Role, Permission, RolePermission, UserRole, Actualite, ActualitePDF, Evenement, EvenementPDF, Archive, RessourceIslamique, RessourceIslamiqueFile, RappelIslamique, InscriptionEvenement, GalerieMedia, PrayerTimeConfig, PrayerSpace
from .serializers import  RoleSerializer, ActualiteSerializer, EvenementSerializer, \
    UserRoleSerializer, PermissionSerializer, RolePermissionSerializer, ArchiveSerializer, RappelIslamiqueSerializer, RessourceIslamiqueSerializer, RessourceIslamiqueListSerializer, InscriptionEvenementSerializer, GalerieMediaSerializer, PrayerTimeConfigSerializer, PrayerSpaceSerializer


def _is_admin_user(user):
    if not user or not getattr(user, "is_authenticated", False):
        return False
    if getattr(user, "is_superuser", False) or getattr(user, "is_staff", False):
        return True
    roles = getattr(user, "roles", None)
    if roles is None:
        return False
    return roles.filter(type__iexact="admin").exists()


class IsAppAdmin(IsAuthenticated):
    def has_permission(self, request, view):
        ok = super().has_permission(request, view)
        if not ok:
            return False
        return _is_admin_user(getattr(request, "user", None))

# Create your views here.

# register


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer

    def get_permissions(self):
        return [IsAuthenticated(), IsRbacManager()]


class PermissionViewSet(viewsets.ModelViewSet):
    queryset = Permission.objects.all()
    serializer_class = PermissionSerializer

    def get_permissions(self):
        return [IsAuthenticated(), IsRbacManager()]


class RolePermissionViewSet(viewsets.ModelViewSet):
    queryset = RolePermission.objects.all()
    serializer_class = RolePermissionSerializer

    def get_permissions(self):
        return [IsAuthenticated(), IsRbacManager()]


class ActualiteViewSet(viewsets.ModelViewSet):
    queryset = Actualite.objects.all()
    serializer_class = ActualiteSerializer
    parser_classes = (MultiPartParser, FormParser)

    def get_queryset(self):
        qs = super().get_queryset()

        now = timezone.now()
        duration_map = {
            "24h": timedelta(hours=24),
            "7 jours": timedelta(days=7),
            "14 jours": timedelta(days=14),
        }

        to_archive = []
        for a in qs.filter(archived=False).exclude(duree="jamais"):
            delta = duration_map.get(a.duree)
            if delta is None:
                continue
            if a.created_at and a.created_at + delta <= now:
                a.archived = True
                to_archive.append(a)

        if to_archive:
            Actualite.objects.bulk_update(to_archive, ["archived"])

        return qs

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        actualite = serializer.save(user=self.request.user)

        type_resource = self.request.data.get("type_resource")
        if type_resource == "pdf":
            pdf_files = self.request.FILES.getlist("fichiers_resource")
            if not pdf_files and self.request.FILES.get("fichier_resource"):
                pdf_files = [self.request.FILES.get("fichier_resource")]
            for f in pdf_files:
                ActualitePDF.objects.create(actualite=actualite, fichier=f)

    def perform_update(self, serializer):
        actualite = serializer.save()

        if actualite.duree == "jamais" and actualite.archived:
            actualite.archived = False
            actualite.save(update_fields=["archived"])

        type_resource = self.request.data.get("type_resource")
        pdf_files = self.request.FILES.getlist("fichiers_resource")
        if not pdf_files and self.request.FILES.get("fichier_resource"):
            pdf_files = [self.request.FILES.get("fichier_resource")]

        if type_resource == "pdf" and pdf_files:
            actualite.pdfs.all().delete()
            for f in pdf_files:
                ActualitePDF.objects.create(actualite=actualite, fichier=f)


class EvenementViewSet(viewsets.ModelViewSet):
    queryset = Evenement.objects.all()
    serializer_class = EvenementSerializer
    parser_classes = (MultiPartParser, FormParser)

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]
        return [IsAppAdmin()]

    def get_queryset(self):
        qs = super().get_queryset().annotate(inscriptions_count=Count("inscriptions"))

        now = timezone.now()
        to_archive = []
        for e in qs.exclude(statut="archive"):
            end_dt = None
            if e.date_fin:
                end_dt = e.date_fin
            elif e.date_debut:
                end_dt = e.date_debut
            else:
                end_dt = datetime.combine(e.date, datetime.max.time())
                end_dt = timezone.make_aware(end_dt, timezone.get_current_timezone())

            if end_dt and end_dt <= now:
                e.statut = "archive"
                to_archive.append(e)

        if to_archive:
            Evenement.objects.bulk_update(to_archive, ["statut"])

        if not _is_admin_user(getattr(self.request, "user", None)):
            qs = qs.filter(statut="active", visibilite="public")
        return qs

    def perform_create(self, serializer):
        evenement = serializer.save(user=self.request.user)

        type_resource = self.request.data.get("type_resource")
        if type_resource == "pdf":
            pdf_files = self.request.FILES.getlist("fichiers_resource")
            if not pdf_files and self.request.FILES.get("fichier_resource"):
                pdf_files = [self.request.FILES.get("fichier_resource")]
            for f in pdf_files:
                EvenementPDF.objects.create(evenement=evenement, fichier=f)

    def perform_update(self, serializer):
        evenement = serializer.save()

        type_resource = self.request.data.get("type_resource")
        pdf_files = self.request.FILES.getlist("fichiers_resource")
        if not pdf_files and self.request.FILES.get("fichier_resource"):
            pdf_files = [self.request.FILES.get("fichier_resource")]

        if type_resource == "pdf" and pdf_files:
            evenement.pdfs.all().delete()
            for f in pdf_files:
                EvenementPDF.objects.create(evenement=evenement, fichier=f)


class InscriptionEvenementViewSet(viewsets.ModelViewSet):
    queryset = InscriptionEvenement.objects.all()
    serializer_class = InscriptionEvenementSerializer

    def get_permissions(self):
        if getattr(self, "action", None) == "mine":
            return [IsAuthenticated()]
        if self.request.method in ("POST",):
            return [AllowAny()]
        return [IsAppAdmin()]

    @action(detail=False, methods=["GET"], permission_classes=[IsAuthenticated])
    def mine(self, request):
        qs = InscriptionEvenement.objects.filter(user=request.user).order_by("-created_at")
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    def get_queryset(self):
        qs = super().get_queryset()
        evenement = self.request.query_params.get("evenement")
        if evenement:
            qs = qs.filter(evenement_id=evenement)
        return qs

    def perform_create(self, serializer):
        user = getattr(self.request, "user", None)
        if user and getattr(user, "is_authenticated", False):
            serializer.save(user=user)
        else:
            serializer.save()

class UserRoleViewSet(viewsets.ModelViewSet):
    queryset = UserRole.objects.all()
    serializer_class = UserRoleSerializer

    def get_permissions(self):
        return [IsAuthenticated(), IsRbacManager()]


class ArchiveViewSet(viewsets.ModelViewSet):
    queryset = Archive.objects.all()
    serializer_class = ArchiveSerializer


class RappelIslamiqueViewSet(viewsets.ModelViewSet):
    queryset = RappelIslamique.objects.all()
    serializer_class = RappelIslamiqueSerializer

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class RessourceIslamiqueViewSet(viewsets.ModelViewSet):
    queryset = RessourceIslamique.objects.all()
    serializer_class = RessourceIslamiqueSerializer
    parser_classes = (MultiPartParser, FormParser)

    def get_queryset(self):
        qs = super().get_queryset()
        if getattr(self, "action", None) == "list":
            return qs.annotate(files_count=Count("files"))
        return qs

    def get_serializer_class(self):
        if getattr(self, "action", None) == "list":
            return RessourceIslamiqueListSerializer
        return super().get_serializer_class()

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]
        if self.request.method == "POST":
            return [IsAuthenticated(), HasPermissionCode("resources:create")]
        if self.request.method in ("PUT", "PATCH"):
            return [IsAuthenticated(), HasPermissionCode("resources:update")]
        if self.request.method == "DELETE":
            return [IsAuthenticated(), HasPermissionCode("resources:delete")]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        resource = serializer.save(user=getattr(self.request, "user", None))

        files = self.request.FILES.getlist("fichiers") or self.request.FILES.getlist("files")
        single = self.request.FILES.get("fichier")
        if single:
            files = files + [single]

        for f in files:
            RessourceIslamiqueFile.objects.create(resource=resource, fichier=f)

    def perform_update(self, serializer):
        resource = serializer.save()

        files = self.request.FILES.getlist("fichiers") or self.request.FILES.getlist("files")
        single = self.request.FILES.get("fichier")
        if single:
            files = files + [single]

        if files:
            resource.files.all().delete()
            for f in files:
                RessourceIslamiqueFile.objects.create(resource=resource, fichier=f)


class GalerieMediaViewSet(viewsets.ModelViewSet):
    queryset = GalerieMedia.objects.all().order_by("-created_at")
    serializer_class = GalerieMediaSerializer
    parser_classes = (MultiPartParser, FormParser)

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]
        return [IsAppAdmin()]

    def get_queryset(self):
        qs = super().get_queryset()
        if not _is_admin_user(getattr(self.request, "user", None)):
            qs = qs.filter(is_active=True)
        return qs

    def perform_create(self, serializer):
        serializer.save(user=getattr(self.request, "user", None), is_active=True)


class PrayerTimeConfigViewSet(viewsets.ModelViewSet):
    queryset = PrayerTimeConfig.objects.all()
    serializer_class = PrayerTimeConfigSerializer

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]
        if self.request.method == "POST":
            return [IsAuthenticated(), HasPermissionCode("prayer_times:create")]
        if self.request.method in ("PUT", "PATCH"):
            return [IsAuthenticated(), HasPermissionCode("prayer_times:update")]
        if self.request.method == "DELETE":
            return [IsAuthenticated(), HasPermissionCode("prayer_times:delete")]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        if _is_admin_user(getattr(self.request, "user", None)):
            return qs
        return qs.filter(is_active=True)

    @action(detail=False, methods=["GET"], permission_classes=[AllowAny])
    def current(self, request):
        qs = PrayerTimeConfig.objects.filter(is_active=True).order_by("-effective_date", "-created_at")
        obj = qs.first()
        if not obj:
            return Response({}, status=200)
        serializer = self.get_serializer(obj)
        return Response(serializer.data)


class PrayerSpaceViewSet(viewsets.ModelViewSet):
    queryset = PrayerSpace.objects.all()
    serializer_class = PrayerSpaceSerializer

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]
        if self.request.method == "POST":
            return [IsAuthenticated(), HasPermissionCode("prayer_spaces:create")]
        if self.request.method in ("PUT", "PATCH"):
            return [IsAuthenticated(), HasPermissionCode("prayer_spaces:update")]
        if self.request.method == "DELETE":
            return [IsAuthenticated(), HasPermissionCode("prayer_spaces:delete")]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        if _is_admin_user(getattr(self.request, "user", None)):
            return qs
        return qs.filter(is_active=True)

    def perform_create(self, serializer):
        serializer.save(user=getattr(self.request, "user", None))


class DashboardStatsViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        members_active = User.objects.filter(is_member=True).count()

        events_count = Evenement.objects.exclude(statut="archive").count()
        resources_count = RessourceIslamique.objects.exclude(statut="archive").count()

        now = timezone.now()
        window_start = now - timedelta(days=30)

        engaged = (
            InscriptionEvenement.objects.filter(created_at__gte=window_start)
            .values("user_id", "email")
            .distinct()
            .count()
        )

        engagement_pct = 0
        if members_active > 0:
            engagement_pct = int(round((engaged / members_active) * 100))

        return Response(
            {
                "members_active": members_active,
                "events": events_count,
                "resources": resources_count,
                "engagement_pct": engagement_pct,
            }
        )
