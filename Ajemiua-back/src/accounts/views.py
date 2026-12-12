# users/views.py

import os
from typing import Optional
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from rest_framework import status
from rest_framework.generics import GenericAPIView, RetrieveUpdateAPIView, RetrieveUpdateDestroyAPIView, ListCreateAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework_simplejwt.tokens import RefreshToken
import pandas as pd
from datetime import datetime
import re

from .permissions import IsAdminUserCustom, IsRbacManager, HasPermissionCode
from .serializers import AdminLoginSerializer

from . import serializers
from .models import CustomUser, UsedMatricule, FcmDevice
from .push import send_to_tokens

User = get_user_model()


def _check_push_public_key(request) -> Optional[Response]:
    expected = (os.environ.get("PUSH_PUBLIC_KEY") or "").strip()
    if not expected:
        return None
    given = (request.headers.get("X-Push-Key") or request.headers.get("x-push-key") or "").strip()
    if given != expected:
        return Response({"detail": "Invalid push key"}, status=status.HTTP_403_FORBIDDEN)
    return None

def _clean_str(value):
    if value is None:
        return ""
    value_str = str(value).strip()
    if value_str.lower() in ("nan", "none"):
        return ""
    return value_str


def _normalize_dataframe_columns(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df.columns = [str(c).strip().lower() for c in df.columns]
    return df


def _read_users_file(uploaded_file):
    name = (uploaded_file.name or "").lower()
    if name.endswith((".xlsx", ".xls")):
        df = pd.read_excel(uploaded_file)
    elif name.endswith((".csv",)):
        # Auto-détection du séparateur (CSV avec ';' très courant)
        try:
            if hasattr(uploaded_file, "seek"):
                uploaded_file.seek(0)
            df = pd.read_csv(uploaded_file, sep=None, engine="python")
        except Exception:
            # Fallbacks explicites
            if hasattr(uploaded_file, "seek"):
                uploaded_file.seek(0)
            try:
                df = pd.read_csv(uploaded_file, sep=";")
            except Exception:
                if hasattr(uploaded_file, "seek"):
                    uploaded_file.seek(0)
                df = pd.read_csv(uploaded_file, sep=",")
    else:
        raise ValueError("Le fichier doit être un fichier Excel (.xlsx, .xls) ou CSV (.csv)")
    return _normalize_dataframe_columns(df)


def _prepare_import_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()

    # Supprimer les lignes entièrement vides
    df = df.dropna(how="all")

    # Trier les lignes avant inscription (ordre demandé)
    sort_cols = [c for c in ["nom", "prenom", "filiere", "genre", "telephone"] if c in df.columns]
    if sort_cols:
        df = df.sort_values(
            by=sort_cols,
            key=lambda s: s.fillna("").astype(str).str.strip().str.lower(),
            kind="mergesort",
        )

    df = df.reset_index(drop=True)
    return df

# L'inscription publique a été supprimée - seuls les admins peuvent créer des utilisateurs

class UserLoginAPIView(GenericAPIView):
    permission_classes = (AllowAny,)
    serializer_class = serializers.UserLoginSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]

        # Vérifier si l'utilisateur est actif (is_member)
        if not user.is_member:
            return Response(
                {"detail": "Votre compte a été désactivé. Veuillez contacter l'administrateur."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Génération des tokens
        token = RefreshToken.for_user(user)

        data = serializers.CustomUserSerializer(user).data
        data["tokens"] = {
            "refresh": str(token),
            "access": str(token.access_token),
        }
        
        # Informer si le mot de passe doit être changé
        if not user.password_changed:
            data["password_change_required"] = True
            data["message"] = "Vous devez changer votre mot de passe à la première connexion."

        return Response(data, status=status.HTTP_200_OK)


class UserLogoutAPIView(GenericAPIView):
    """
    An endpoint to logout users.
    """

    permission_classes = (IsAuthenticated,)

    def post(self, request, *args, **kwargs):
        try:
            refresh_token = request.data["refresh"]
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response(status=status.HTTP_205_RESET_CONTENT)
        except Exception as e:
            return Response(status=status.HTTP_400_BAD_REQUEST)

class UserAPIView(RetrieveUpdateAPIView):
    """
    Get, Update user information
    """

    permission_classes = (IsAuthenticated,)
    serializer_class = serializers.CustomUserSerializer

    def get_object(self):
        user = getattr(self.request, "user", None)
        if not user or not getattr(user, "is_authenticated", False):
            return user

        return (
            User.objects.select_related()
            .prefetch_related("roles")
            .get(pk=user.pk)
        )


class UserPermissionsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = getattr(request, "user", None)
        if not user or not getattr(user, "is_authenticated", False):
            return Response([], status=status.HTTP_200_OK)

        if getattr(user, "is_superuser", False) or getattr(user, "is_staff", False):
            from api.models import Permission
            codes = list(Permission.objects.values_list("code", flat=True))
            return Response(codes, status=status.HTTP_200_OK)

        roles = getattr(user, "roles", None)
        if roles is None:
            return Response([], status=status.HTTP_200_OK)

        from api.models import RolePermission

        role_ids = list(roles.values_list("id", flat=True))
        codes = list(
            RolePermission.objects.filter(role_id__in=role_ids)
            .select_related("permission")
            .values_list("permission__code", flat=True)
            .distinct()
        )

        return Response(codes, status=status.HTTP_200_OK)



class AdminLoginAPIView(GenericAPIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = AdminLoginSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]
        token = RefreshToken.for_user(user)

        return Response({
            "admin": serializers.CustomUserSerializer(user).data,
            "tokens": {
                "refresh": str(token),
                "access": str(token.access_token)
            }
        })
class AdminUserListAPIView(ListCreateAPIView):
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.request.method == "OPTIONS":
            permission_classes = [AllowAny]
        elif self.request.method == "GET":
            permission_classes = [IsAuthenticated, HasPermissionCode("members:read")]
        elif self.request.method == "POST":
            permission_classes = [IsAuthenticated, HasPermissionCode("members:create")]
        else:
            permission_classes = [IsAuthenticated, IsRbacManager]

        permissions = []
        for perm in permission_classes:
            if isinstance(perm, type):
                permissions.append(perm())
            else:
                permissions.append(perm)
        return permissions

    def get_queryset(self):
        return User.objects.all().order_by('-date_joined')

    def get_serializer_class(self):
        if self.request.method == "POST":
            return serializers.AdminUserCreateSerializer
        return serializers.AdminUserSerializer

    def _filiere_initials(self, filiere: str) -> str:
        cleaned = re.sub(r"[^A-Za-z]", "", (filiere or "").upper())
        if not cleaned:
            return "ETU"
        return cleaned[:3].ljust(3, "X")

    def _build_matricule(self, prefix: str, rank: int, year_suffix: str) -> str:
        return f"{prefix}{rank:03d}{year_suffix}"

    def _increment_matricule_rank(self, matricule: str, prefix: str, year_suffix: str) -> str:
        try:
            rank_str = matricule[len(prefix):len(prefix) + 3]
            current_rank = int(rank_str)
        except Exception:
            current_rank = -1

        next_rank = current_rank + 1
        if next_rank > 999:
            raise ValueError("Le rang d'inscription a atteint la limite (999) pour cette filière et cette année.")

        return self._build_matricule(prefix, next_rank, year_suffix)

    def _create_user_with_same_rules(self, payload):
        payload = payload.copy()

        if payload.get("telephone") and User.objects.filter(telephone=payload.get("telephone")).exists():
            return None, Response(
                {"detail": "Ce numéro de téléphone est déjà utilisé par un autre utilisateur."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not payload.get("matricule"):
            if not payload.get("filiere"):
                return None, Response(
                    {"detail": "Le champ 'filiere' est requis pour générer automatiquement le matricule."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            try:
                prefix = self._filiere_initials(payload.get("filiere"))
                year_suffix = datetime.now().strftime("%y")
                candidate = self._generate_unique_matricule(payload.get("filiere"))

                attempts = 0
                while User.objects.filter(matricule=candidate).exists() or UsedMatricule.objects.filter(matricule=candidate).exists():
                    candidate = self._increment_matricule_rank(candidate, prefix=prefix, year_suffix=year_suffix)
                    attempts += 1
                    if attempts > 1000:
                        raise ValueError("Impossible de générer un matricule unique (trop de tentatives).")

                payload["matricule"] = candidate
            except ValueError as e:
                return None, Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        elif User.objects.filter(matricule=payload.get("matricule")).exists() or UsedMatricule.objects.filter(matricule=payload.get("matricule")).exists():
            return None, Response(
                {"detail": "Ce matricule existe déjà."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = self.get_serializer(data=payload)
        serializer.is_valid(raise_exception=True)

        prefix = self._filiere_initials(payload.get("filiere")) if payload.get("filiere") else None
        year_suffix = datetime.now().strftime("%y")

        for _ in range(1000):
            try:
                with transaction.atomic():
                    user_obj = serializer.save()
                break
            except IntegrityError:
                if payload.get("telephone") and User.objects.filter(telephone=payload.get("telephone")).exists():
                    return None, Response(
                        {"detail": "Ce numéro de téléphone est déjà utilisé par un autre utilisateur."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if not prefix or not payload.get("matricule"):
                    return None, Response(
                        {"detail": "Contrainte d'unicité violée (matricule ou téléphone déjà existant)."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                try:
                    payload["matricule"] = self._increment_matricule_rank(
                        payload.get("matricule"),
                        prefix=prefix,
                        year_suffix=year_suffix,
                    )
                except ValueError as e:
                    return None, Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

                if UsedMatricule.objects.filter(matricule=payload.get("matricule")).exists():
                    continue

                serializer = self.get_serializer(data=payload)
                serializer.is_valid(raise_exception=True)
        else:
            return None, Response(
                {"detail": "Impossible de créer l'utilisateur (trop de collisions sur le matricule)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            from api.models import Role

            etudiant_role, _ = Role.objects.get_or_create(type="étudiant")
            if not user_obj.roles.filter(type__iexact="étudiant").exists():
                user_obj.roles.add(etudiant_role)
        except Exception:
            pass

        return user_obj, None

    def _generate_unique_matricule(self, filiere: str) -> str:
        prefix = self._filiere_initials(filiere)
        year_suffix = datetime.now().strftime("%y")
        pattern = rf"^{re.escape(prefix)}\\d{{3}}{re.escape(year_suffix)}$"

        user_matricules = (
            User.objects.filter(matricule__regex=pattern)
            .values_list("matricule", flat=True)
        )
        used_matricules = (
            UsedMatricule.objects.filter(matricule__regex=pattern)
            .values_list("matricule", flat=True)
        )

        max_rank = -1
        for m in list(user_matricules) + list(used_matricules):
            try:
                rank_str = m[len(prefix):len(prefix) + 3]
                max_rank = max(max_rank, int(rank_str))
            except Exception:
                continue

        next_rank = max_rank + 1
        if next_rank > 999:
            raise ValueError("Le rang d'inscription a atteint la limite (999) pour cette filière et cette année.")

        return self._build_matricule(prefix, next_rank, year_suffix)

    def create(self, request, *args, **kwargs):
        payload = request.data.copy()

        user_obj, error_response = self._create_user_with_same_rules(payload)
        if error_response is not None:
            return error_response

        default_password = payload.get("default_password") or "Etudiant123"

        return Response(
            {
                "user": serializers.AdminUserSerializer(user_obj).data,
                "credentials": {
                    "matricule": user_obj.matricule,
                    "password": default_password,
                },
            },
            status=status.HTTP_201_CREATED,
        )







class UserDetailAPIView(RetrieveUpdateDestroyAPIView):
    """
    Voir et modifier les détails d'un utilisateur spécifique (pour l'admin)
    """
    permission_classes = [IsAuthenticated, IsRbacManager]
    serializer_class = serializers.AdminUserSerializer
    queryset = User.objects.all()
    lookup_field = 'id'


class ImportUsersFromExcelAPIView(APIView):
    """
    Importe des utilisateurs depuis un fichier Excel
    Format Excel attendu: matricule, nom, prenom, telephone
    """
    permission_classes = [IsAuthenticated, IsRbacManager]
    parser_classes = [MultiPartParser, FormParser]
    
    def post(self, request, *args, **kwargs):
        # Vérifier que le fichier est présent
        if 'file' not in request.FILES:
            return Response(
                {
                    "detail": "Aucun fichier fourni.",
                    "instructions": "Utilisez 'form-data' dans Postman avec la clé 'file' de type File"
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        
        uploaded_file = request.FILES['file']

        default_password = request.data.get('default_password', 'Etudiant123')
        try:
            df = _read_users_file(uploaded_file)

            df = _prepare_import_dataframe(df)
            
            # Vérifier que le DataFrame n'est pas vide
            if df.empty:
                return Response(
                    {"detail": "Le fichier Excel est vide."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            required_columns = ['nom', 'prenom', 'telephone']
            missing_columns = [col for col in required_columns if col not in df.columns]
            
            if missing_columns:
                return Response(
                    {
                        "detail": f"Colonnes manquantes dans le fichier Excel: {', '.join(missing_columns)}",
                        "colonnes_requises": required_columns,
                        "colonnes_trouvees": list(df.columns)
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            created = []
            errors = []

            admin_creator = AdminUserListAPIView()
            admin_creator.request = request
            admin_creator.format_kwarg = None

            for index, row in df.iterrows():
                row_number = int(index) + 2
                try:
                    payload = {
                        "matricule": _clean_str(row.get("matricule")) or None,
                        "nom": _clean_str(row.get("nom")),
                        "prenom": _clean_str(row.get("prenom")),
                        "telephone": _clean_str(row.get("telephone")),
                        "filiere": _clean_str(row.get("filiere")) or None,
                        "genre": _clean_str(row.get("genre")) or None,
                        "default_password": default_password,
                    }

                    if not payload.get("nom") or not payload.get("prenom") or not payload.get("telephone"):
                        errors.append({
                            "row": row_number,
                            "detail": "Champs requis manquants (nom, prenom, telephone).",
                        })
                        continue

                    user_obj, error_response = admin_creator._create_user_with_same_rules(payload)
                    if error_response is not None:
                        errors.append({
                            "row": row_number,
                            "detail": error_response.data.get("detail") if hasattr(error_response, "data") else "Erreur",
                        })
                        continue

                    created.append({
                        "user": serializers.AdminUserSerializer(user_obj).data,
                        "credentials": {
                            "matricule": user_obj.matricule,
                            "password": default_password,
                        },
                    })
                except Exception as e:
                    errors.append({"row": row_number, "detail": str(e)})

            if not created:
                return Response(
                    {
                        "detail": "Aucun utilisateur n'a été créé.",
                        "created_count": 0,
                        "error_count": len(errors),
                        "errors": errors,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            return Response(
                {
                    "message": "Import terminé.",
                    "created_count": len(created),
                    "error_count": len(errors),
                    "created": created,
                    "errors": errors,
                },
                status=status.HTTP_201_CREATED,
            )
            
        except pd.errors.EmptyDataError:
            return Response(
                {"detail": "Le fichier Excel est vide ou ne contient pas de données."},
                status=status.HTTP_400_BAD_REQUEST
            )
        except pd.errors.ExcelFileError as e:
            return Response(
                {
                    "detail": "Erreur lors de la lecture du fichier Excel.",
                    "erreur": str(e),
                    "instructions": "Assurez-vous que le fichier est un fichier Excel valide (.xlsx ou .xls)"
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        except ValueError as e:
            return Response(
                {
                    "detail": str(e),
                    "fichier_recu": uploaded_file.name,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        except Exception as e:
            import traceback
            return Response(
                {
                    "detail": f"Erreur lors du traitement du fichier Excel: {str(e)}",
                    "type_erreur": type(e).__name__,
                    "traceback": traceback.format_exc() if settings.DEBUG else None
                },
                status=status.HTTP_400_BAD_REQUEST
            )


class ChangePasswordAPIView(APIView):
    """
    Permet à un utilisateur de changer son mot de passe
    Si password_changed=False, c'est obligatoire à la première connexion
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, *args, **kwargs):
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        
        if not old_password or not new_password:
            return Response(
                {"detail": "Les champs 'old_password' et 'new_password' sont requis."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        user = request.user
        
        # Vérifier l'ancien mot de passe
        if not user.check_password(old_password):
            return Response(
                {"detail": "Ancien mot de passe incorrect."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Vérifier que le nouveau mot de passe est différent
        if user.check_password(new_password):
            return Response(
                {"detail": "Le nouveau mot de passe doit être différent de l'ancien."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Changer le mot de passe
        user.set_password(new_password)
        user.password_changed = True
        user.save()
        
        return Response(
            {"message": "Mot de passe changé avec succès."},
            status=status.HTTP_200_OK
        )


class RegisterFcmTokenAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        key_error = _check_push_public_key(request)
        if key_error is not None:
            return key_error

        serializer = serializers.FcmTokenSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = serializer.validated_data["token"]

        device, created = FcmDevice.objects.get_or_create(
            token=token,
            defaults={"is_active": True},
        )

        if not created:
            if not device.is_active:
                device.is_active = True
                device.save(update_fields=["is_active", "updated_at"])

        return Response({"token": token}, status=status.HTTP_200_OK)


class UnregisterFcmTokenAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        key_error = _check_push_public_key(request)
        if key_error is not None:
            return key_error

        serializer = serializers.FcmTokenSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = serializer.validated_data["token"]
        FcmDevice.objects.filter(token=token).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PushTestAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        title = request.data.get("title") or "AJEMIUA"
        body = request.data.get("body") or "Notification de test"
        url = request.data.get("url") or "/"

        tokens = list(
            FcmDevice.objects.filter(is_active=True).values_list("token", flat=True)
        )

        try:
            success, failure, invalid_tokens = send_to_tokens(tokens, title=title, body=body, url=url)
        except Exception as e:
            return Response(
                {
                    "detail": "Échec envoi notification (Firebase Admin non configuré ?)" ,
                    "error": str(e),
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        if invalid_tokens:
            FcmDevice.objects.filter(token__in=invalid_tokens).delete()

        return Response(
            {
                "success": success,
                "failure": failure,
                "devices": len(tokens),
            },
            status=status.HTTP_200_OK,
        )






