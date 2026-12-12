# users/serializers.py

from django.contrib.auth import authenticate
from rest_framework import serializers

from .models import CustomUser
from api.models import Role


class NestedRoleSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    type = serializers.CharField()
    auteur_role = serializers.IntegerField(allow_null=True, required=False)

class CustomUserSerializer(serializers.ModelSerializer):
    """
    Serializer pour les utilisateurs (exclut le mot de passe)
    """
    date_joined = serializers.DateTimeField(read_only=True)
    is_admin = serializers.SerializerMethodField()
    roles = NestedRoleSerializer(many=True, read_only=True)
    
    class Meta:
        model = CustomUser
        fields = [
            "id",
            "matricule",
            "nom",
            "prenom",
            "filiere",
            "genre",
            "telephone",
            "date_joined",
            "is_member",
            "is_admin",
            "password_changed",
            "roles",
        ]
        read_only_fields = ["id", "date_joined"]
        
    def to_internal_value(self, data):
        """
        Ignore date_joined s'il est envoyé dans la requête (protection)
        """
        if isinstance(data, dict) and 'date_joined' in data:
            data = data.copy()
            data.pop('date_joined', None)
        return super().to_internal_value(data)

    def get_is_admin(self, obj):
        return obj.roles.filter(type__iexact="admin").exists()


class AdminUserSerializer(serializers.ModelSerializer):
    """
    Serializer pour l'admin avec plus de détails
    """
    date_joined = serializers.DateTimeField(read_only=True)
    is_admin = serializers.SerializerMethodField()
    roles = NestedRoleSerializer(many=True, read_only=True)
    roles_ids = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Role.objects.all(),
        source="roles",
        write_only=True,
        required=False,
    )
    
    class Meta:
        model = CustomUser
        fields = [
            "id",
            "matricule",
            "nom",
            "prenom",
            "filiere",
            "genre",
            "telephone",
            "date_joined",
            "is_member",
            "is_admin",
            "password_changed",
            "roles",
            "roles_ids",
        ]
        read_only_fields = ["id", "date_joined"]
        
    def to_internal_value(self, data):
        """
        Ignore date_joined s'il est envoyé dans la requête (protection)
        """
        if isinstance(data, dict) and 'date_joined' in data:
            data = data.copy()
            data.pop('date_joined', None)
        return super().to_internal_value(data)

    def get_is_admin(self, obj):
        return obj.roles.filter(type__iexact="admin").exists()

    def update(self, instance, validated_data):
        roles = validated_data.pop("roles", None)

        if roles is not None and getattr(instance, "matricule", None) == "ADMIN001":
            raise serializers.ValidationError({"roles_ids": "Le rôle du System Admin n'est pas modifiable."})

        instance = super().update(instance, validated_data)
        if roles is not None:
            instance.roles.set(roles)
            try:
                instance.refresh_from_db()
            except Exception:
                pass
            try:
                cache = getattr(instance, "_prefetched_objects_cache", None)
                if isinstance(cache, dict) and "roles" in cache:
                    cache.pop("roles", None)
            except Exception:
                pass
        return instance

class UserLoginSerializer(serializers.Serializer):
    matricule = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(matricule=data["matricule"], password=data["password"])

        if user is None:
            raise serializers.ValidationError("Matricule ou mot de passe incorrect.")

        data["user"] = user
        return data


class FcmTokenSerializer(serializers.Serializer):
    token = serializers.CharField(trim_whitespace=True)


class AdminUserCreateSerializer(serializers.ModelSerializer):
    default_password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = CustomUser
        fields = [
            "matricule",
            "nom",
            "prenom",
            "telephone",
            "filiere",
            "genre",
            "default_password",
        ]

        extra_kwargs = {
            "nom": {"required": True, "allow_blank": False, "trim_whitespace": True},
            "prenom": {"required": True, "allow_blank": False, "trim_whitespace": True},
            "telephone": {"required": True, "allow_blank": False, "trim_whitespace": True},
            "filiere": {"required": True, "allow_blank": False, "trim_whitespace": True},
            "genre": {"required": True, "allow_blank": False, "trim_whitespace": True},
        }

    def validate_genre(self, value):
        if value in (None, ""):
            raise serializers.ValidationError("Le genre est requis.")
        if value not in ("M", "F"):
            raise serializers.ValidationError("Le genre doit être 'M' ou 'F'.")
        return value

    def validate_filiere(self, value):
        if value is None:
            raise serializers.ValidationError("La filière est requise.")
        if not str(value).strip():
            raise serializers.ValidationError("La filière est requise.")
        return value

    def create(self, validated_data):
        default_password = validated_data.pop("default_password", "")
        password = default_password or "Etudiant123"

        user = CustomUser.objects.create_user(
            matricule=validated_data.get("matricule"),
            nom=validated_data.get("nom"),
            prenom=validated_data.get("prenom"),
            telephone=validated_data.get("telephone"),
            password=password,
            filiere=validated_data.get("filiere"),
            genre=validated_data.get("genre"),
        )
        user.password_changed = False
        user.save(update_fields=["password_changed"])
        return user

class AdminLoginSerializer(serializers.Serializer):
    matricule = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(matricule=data["matricule"], password=data["password"])

        if user is None:
            raise serializers.ValidationError("Identifiants incorrects.")

        # Seuls les utilisateurs ayant le rôle "admin" peuvent se connecter à l'interface admin
        if not user.roles.filter(type__iexact="admin").exists():
            raise serializers.ValidationError("Vous n'êtes pas autorisé.")

        data["user"] = user
        return data




