import os

import cloudinary.utils
from rest_framework import serializers

from .models import Role, Permission, RolePermission, RappelIslamique, Archive, Actualite, ActualitePDF, RessourceIslamique, RessourceIslamiqueFile, UserRole, Evenement, EvenementPDF, InscriptionEvenement, GalerieMedia, PrayerTimeConfig, PrayerSpace


MAX_UPLOAD_BYTES = 10 * 1024 * 1024


def _cloudinary_signed_download_url(field_file):
    if not field_file:
        return ""
    name = getattr(field_file, "name", "") or ""
    if not name:
        return ""

    direct_url = ""
    try:
        direct_url = getattr(field_file, "url", "") or ""
    except Exception:
        direct_url = ""

    public_id_noext, ext = os.path.splitext(name)
    fmt = (ext[1:] if ext.startswith(".") else ext) or None
    public_id_full = name

    try:
        candidates = []
        if fmt:
            candidates.append((public_id_noext, {"format": fmt}))
        candidates.append((public_id_full, {}))

        for public_id, extra in candidates:
            url, _ = cloudinary.utils.cloudinary_url(
                public_id,
                resource_type="raw",
                type="upload",
                secure=True,
                sign_url=True,
                **extra,
            )
            if url:
                return url
    except Exception:
        pass

    try:
        if isinstance(direct_url, str) and direct_url:
            return direct_url
        return field_file.url
    except Exception:
        return str(field_file)


class RappelIslamiqueSerializer(serializers.ModelSerializer):
    class Meta:
        model = RappelIslamique
        fields = "__all__"
        extra_kwargs = {
            "user": {"read_only": True},
        }


class ActualiteSerializer(serializers.ModelSerializer):
    user_display = serializers.SerializerMethodField(read_only=True)
    pdfs = serializers.SerializerMethodField(read_only=True)
    fichier_resource_url = serializers.SerializerMethodField(read_only=True)

    def get_pdfs(self, obj):
        return ActualitePDFSerializer(
            obj.pdfs.all(), many=True, context=self.context
        ).data

    def get_user_display(self, obj):
        user = getattr(obj, "user", None)
        if not user:
            return ""
        nom = getattr(user, "nom", "")
        prenom = getattr(user, "prenom", "")
        full_name = f"{nom} {prenom}".strip()
        if full_name:
            return full_name
        matricule = getattr(user, "matricule", "")
        if matricule:
            return matricule
        return str(getattr(user, "id", ""))

    def get_fichier_resource_url(self, obj):
        fichier = getattr(obj, "fichier_resource", None)
        if not fichier:
            return ""
        return _cloudinary_signed_download_url(fichier)

    def validate(self, attrs):
        statut = attrs.get("statut")
        if statut and statut not in ("active", "archive"):
            raise serializers.ValidationError(
                {
                    "statut": "Statut invalide. Valeurs autorisées: active, archive."
                }
            )

        type_resource = attrs.get("type_resource")
        lien_resource = attrs.get("lien_resource")
        fichier_resource = attrs.get("fichier_resource")

        request = self.context.get("request")
        uploaded_pdfs = []
        if request is not None:
            uploaded_pdfs = request.FILES.getlist("fichiers_resource")

        if not type_resource:
            return attrs

        if type_resource == "lien":
            if not lien_resource:
                raise serializers.ValidationError(
                    {
                        "lien_resource": "Le lien resource est requis quand type_resource = lien."
                    }
                )
            if fichier_resource:
                raise serializers.ValidationError(
                    {
                        "fichier_resource": "Ne pas fournir de fichier quand type_resource = lien."
                    }
                )
            if uploaded_pdfs:
                raise serializers.ValidationError(
                    {
                        "fichiers_resource": "Ne pas fournir de fichiers quand type_resource = lien."
                    }
                )
        elif type_resource == "pdf":
            if not fichier_resource and not uploaded_pdfs:
                raise serializers.ValidationError(
                    {
                        "fichiers_resource": "Au moins un fichier PDF est requis quand type_resource = pdf."
                    }
                )
            if lien_resource:
                raise serializers.ValidationError(
                    {
                        "lien_resource": "Ne pas fournir de lien quand type_resource = pdf."
                    }
                )

            allowed_ext = (".pdf", ".docx", ".pptx")
            for f in ([fichier_resource] if fichier_resource else []) + list(uploaded_pdfs):
                if not f:
                    continue
                name = (getattr(f, "name", "") or "").lower()
                if not any(name.endswith(ext) for ext in allowed_ext):
                    raise serializers.ValidationError(
                        {
                            "fichiers_resource": "Extensions autorisées: .pdf, .docx, .pptx"
                        }
                    )
                size = getattr(f, "size", None)
                if size is not None and size > MAX_UPLOAD_BYTES:
                    raise serializers.ValidationError(
                        {"fichiers_resource": "Fichier trop volumineux (max 10MB)."}
                    )
        else:
            raise serializers.ValidationError(
                {
                    "type_resource": "Type resource invalide. Valeurs autorisées: lien, pdf."
                }
            )

        return attrs

    class Meta:
        model = Actualite
        fields = "__all__"
        extra_kwargs = {
            "user": {"read_only": True},
            "media": {"required": True},
        }


class ActualitePDFSerializer(serializers.ModelSerializer):
    fichier_url = serializers.SerializerMethodField(read_only=True)

    def get_fichier_url(self, obj):
        return _cloudinary_signed_download_url(getattr(obj, "fichier", None))

    class Meta:
        model = ActualitePDF
        fields = "__all__"


class RessourceIslamiqueSerializer(serializers.ModelSerializer):
    files = serializers.SerializerMethodField(read_only=True)
    fichier = serializers.SerializerMethodField(read_only=True)

    def get_files(self, obj):
        return RessourceIslamiqueFileSerializer(
            obj.files.all(), many=True, context=self.context
        ).data

    def get_fichier(self, obj):
        first = obj.files.all().first()
        if not first or not getattr(first, "fichier", None):
            return ""
        try:
            return first.fichier.url
        except Exception:
            return str(first.fichier)

    def validate(self, attrs):
        instance = getattr(self, "instance", None)

        res_type = attrs.get("type")
        if res_type is None and instance is not None:
            res_type = getattr(instance, "type", None)

        url = attrs.get("url")
        if url is None and instance is not None:
            url = getattr(instance, "url", None)

        contenu = attrs.get("contenu")
        if contenu is None and instance is not None:
            contenu = getattr(instance, "contenu", "")

        request = self.context.get("request")
        uploaded_files = []
        if request is not None:
            uploaded_files = request.FILES.getlist("fichiers") or request.FILES.getlist("files")
            single = request.FILES.get("fichier")
            if single:
                uploaded_files = uploaded_files + [single]

        has_existing_files = False
        if instance is not None:
            try:
                has_existing_files = instance.files.exists()
            except Exception:
                has_existing_files = False

        has_files_now = bool(uploaded_files) or has_existing_files

        if not res_type:
            return attrs

        allowed_ext_by_type = {
            "pdf": {".pdf", ".docx", ".pptx"},
            "audio": {".mp3"},
            "video": {".mp4"},
        }

        for f in uploaded_files:
            name = (getattr(f, "name", "") or "").lower()
            size = getattr(f, "size", None)
            if size is not None and size > MAX_UPLOAD_BYTES:
                raise serializers.ValidationError(
                    {"fichiers": "Fichier trop volumineux (max 10MB)."}
                )
            if res_type in allowed_ext_by_type:
                if not any(name.endswith(ext) for ext in allowed_ext_by_type[res_type]):
                    raise serializers.ValidationError(
                        {
                            "fichiers": f"Extension invalide pour type={res_type}."
                        }
                    )
            else:
                if not (
                    name.endswith(".pdf")
                    or name.endswith(".docx")
                    or name.endswith(".pptx")
                    or name.endswith(".mp3")
                    or name.endswith(".mp4")
                ):
                    raise serializers.ValidationError(
                        {
                            "fichiers": "Extensions autorisées: .pdf, .docx, .pptx, .mp3, .mp4"
                        }
                    )

        if res_type in ("article", "pdf", "audio", "video"):
            if not url and not has_files_now:
                raise serializers.ValidationError(
                    {"url": "Fournir url ou au moins un fichier uploadé."}
                )
            return attrs

        return attrs

    class Meta:
        model = RessourceIslamique
        fields = "__all__"


class RessourceIslamiqueListSerializer(serializers.ModelSerializer):
    files_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = RessourceIslamique
        fields = "__all__"


class RessourceIslamiqueFileSerializer(serializers.ModelSerializer):
    fichier_url = serializers.SerializerMethodField(read_only=True)

    def get_fichier_url(self, obj):
        return _cloudinary_signed_download_url(getattr(obj, "fichier", None))

    class Meta:
        model = RessourceIslamiqueFile
        fields = "__all__"


class EvenementSerializer(serializers.ModelSerializer):
    inscriptions_count = serializers.IntegerField(read_only=True)
    pdfs = serializers.SerializerMethodField(read_only=True)
    fichier_resource_url = serializers.SerializerMethodField(read_only=True)

    def get_pdfs(self, obj):
        return EvenementPDFSerializer(
            obj.pdfs.all(), many=True, context=self.context
        ).data

    def get_fichier_resource_url(self, obj):
        fichier = getattr(obj, "fichier_resource", None)
        if not fichier:
            return ""
        return _cloudinary_signed_download_url(fichier)

    def validate(self, attrs):
        type_resource = attrs.get("type_resource")
        lien_resource = attrs.get("lien_resource")
        fichier_resource = attrs.get("fichier_resource")

        request = self.context.get("request")
        uploaded_pdfs = []
        if request is not None:
            uploaded_pdfs = request.FILES.getlist("fichiers_resource")

        if not type_resource:
            return attrs

        if type_resource == "lien":
            if not lien_resource:
                raise serializers.ValidationError(
                    {
                        "lien_resource": "Le lien resource est requis quand type_resource = lien."
                    }
                )
            if fichier_resource:
                raise serializers.ValidationError(
                    {
                        "fichier_resource": "Ne pas fournir de fichier quand type_resource = lien."
                    }
                )
            if uploaded_pdfs:
                raise serializers.ValidationError(
                    {
                        "fichiers_resource": "Ne pas fournir de fichiers quand type_resource = lien."
                    }
                )
        elif type_resource == "pdf":
            if not fichier_resource and not uploaded_pdfs:
                raise serializers.ValidationError(
                    {
                        "fichiers_resource": "Au moins un fichier PDF est requis quand type_resource = pdf."
                    }
                )
            if lien_resource:
                raise serializers.ValidationError(
                    {
                        "lien_resource": "Ne pas fournir de lien quand type_resource = pdf."
                    }
                )

            allowed_ext = (".pdf", ".docx", ".pptx")
            for f in ([fichier_resource] if fichier_resource else []) + list(uploaded_pdfs):
                if not f:
                    continue
                name = (getattr(f, "name", "") or "").lower()
                if not any(name.endswith(ext) for ext in allowed_ext):
                    raise serializers.ValidationError(
                        {
                            "fichiers_resource": "Extensions autorisées: .pdf, .docx, .pptx"
                        }
                    )
                size = getattr(f, "size", None)
                if size is not None and size > MAX_UPLOAD_BYTES:
                    raise serializers.ValidationError(
                        {"fichiers_resource": "Fichier trop volumineux (max 10MB)."}
                    )
        else:
            raise serializers.ValidationError(
                {
                    "type_resource": "Type resource invalide. Valeurs autorisées: lien, pdf."
                }
            )

        return attrs

    class Meta:
        model = Evenement
        fields = "__all__"


class EvenementPDFSerializer(serializers.ModelSerializer):
    fichier_url = serializers.SerializerMethodField(read_only=True)

    def get_fichier_url(self, obj):
        return _cloudinary_signed_download_url(getattr(obj, "fichier", None))

    class Meta:
        model = EvenementPDF
        fields = "__all__"


class InscriptionEvenementSerializer(serializers.ModelSerializer):
    user_display = serializers.SerializerMethodField(read_only=True)
    user_matricule = serializers.SerializerMethodField(read_only=True)
    user_telephone = serializers.SerializerMethodField(read_only=True)

    def get_user_display(self, obj):
        user = getattr(obj, "user", None)
        if not user:
            return ""
        nom = getattr(user, "nom", "")
        prenom = getattr(user, "prenom", "")
        full_name = f"{nom} {prenom}".strip()
        if full_name:
            return full_name
        matricule = getattr(user, "matricule", "")
        if matricule:
            return matricule
        email = getattr(user, "email", "")
        if email:
            return email
        return str(getattr(user, "id", ""))

    def get_user_matricule(self, obj):
        user = getattr(obj, "user", None)
        if not user:
            return ""
        return getattr(user, "matricule", "") or ""

    def get_user_telephone(self, obj):
        user = getattr(obj, "user", None)
        if not user:
            return ""
        return getattr(user, "telephone", "") or ""

    class Meta:
        model = InscriptionEvenement
        fields = "__all__"
        extra_kwargs = {
            "user": {"read_only": True},
            "statut": {"read_only": True},
        }

    def validate(self, attrs):
        request = self.context.get("request")
        user = getattr(request, "user", None) if request is not None else None
        is_authenticated = bool(user and getattr(user, "is_authenticated", False))

        if is_authenticated:
            if attrs.get("email") or attrs.get("nom_complet") or attrs.get("telephone"):
                raise serializers.ValidationError(
                    "Ne pas fournir email/nom/téléphone quand l'utilisateur est connecté."
                )
            return attrs

        if not attrs.get("email") or not attrs.get("nom_complet"):
            raise serializers.ValidationError(
                {"email": "Requis", "nom_complet": "Requis"}
            )

        return attrs


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = "__all__"


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = "__all__"


class RolePermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RolePermission
        fields = "__all__"


class ArchiveSerializer(serializers.ModelSerializer):
    class Meta:
        model = Archive
        fields = "__all__"


class UserRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserRole
        fields = "__all__"


class GalerieMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = GalerieMedia
        fields = "__all__"
        extra_kwargs = {
            "user": {"read_only": True},
        }

    def validate(self, attrs):
        instance = getattr(self, "instance", None)

        media_type = attrs.get("type")
        if media_type is None and instance is not None:
            media_type = getattr(instance, "type", None)

        image = attrs.get("image")
        if image is None and instance is not None:
            image = getattr(instance, "image", None)

        video = attrs.get("video")
        if video is None and instance is not None:
            video = getattr(instance, "video", None)

        if media_type == "photo":
            if not image:
                raise serializers.ValidationError({"image": "Image requise pour un media de type photo."})
            if video:
                raise serializers.ValidationError({"video": "Ne pas fournir de vidéo quand type = photo."})

        if media_type == "video":
            if not video:
                raise serializers.ValidationError({"video": "Fichier vidéo requis pour un media de type video."})
            if image:
                raise serializers.ValidationError({"image": "Ne pas fournir d'image quand type = video."})

        return attrs


class PrayerTimeConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = PrayerTimeConfig
        fields = "__all__"


class PrayerSpaceSerializer(serializers.ModelSerializer):
    class Meta:
        model = PrayerSpace
        fields = "__all__"
        extra_kwargs = {
            "user": {"read_only": True},
        }
