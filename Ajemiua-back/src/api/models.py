from django.conf import settings
from django.db import models

from cloudinary_storage.storage import RawMediaCloudinaryStorage, VideoMediaCloudinaryStorage


class Role(models.Model):
    type = models.CharField(max_length=20, unique=True)
    auteur_role = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True
    )

    def __str__(self):
        return f"{self.type}--{self.auteur_role}"


class UserRole(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role = models.ForeignKey("Role", on_delete=models.CASCADE)
    date_attribution = models.DateTimeField(auto_now_add=True)

    # Ici ca veut qu'on peut pas avoir deux mm enregistrements

    def str(self):
        return f"{self.user.matricule}--{self.role.type}"

    class Meta:
        unique_together = ("user", "role")


class Permission(models.Model):
    code = models.CharField(max_length=120, unique=True)
    label = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["code"]

    def __str__(self):
        return self.code


class RolePermission(models.Model):
    role = models.ForeignKey("Role", on_delete=models.CASCADE)
    permission = models.ForeignKey("Permission", on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("role", "permission")
        ordering = ["role_id", "permission_id"]

    def __str__(self):
        return f"{self.role_id}::{self.permission_id}"


class Actualite(models.Model):
    titre = models.CharField(max_length=30)
    contenu = models.TextField()
    media = models.ImageField(upload_to="media_actualite/")
    date = models.DateField()
    type = models.CharField(max_length=20)
    duree = models.CharField(max_length=20, default="jamais")
    archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    type_resource = models.CharField(max_length=10, null=True, blank=True)
    lien_resource = models.URLField(null=True, blank=True)
    fichier_resource = models.FileField(
        upload_to="resource_actualite/",
        storage=RawMediaCloudinaryStorage(),
        null=True,
        blank=True,
    )
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)

    def __str__(self):
        return f"{self.titre}--{self.date}"


class ActualitePDF(models.Model):
    actualite = models.ForeignKey(
        Actualite, on_delete=models.CASCADE, related_name="pdfs"
    )
    fichier = models.FileField(
        upload_to="resource_actualite/",
        storage=RawMediaCloudinaryStorage(),
    )

    def __str__(self):
        return f"{self.actualite.titre}--PDF"


class RappelIslamique(models.Model):
    contenu_arabe = models.TextField(null=True)
    traduction = models.TextField(null=True, blank=True)
    type = models.CharField(max_length=30)
    rapporter_par = models.CharField(max_length=50, null=True, blank=True)
    source = models.CharField(max_length=100, null=True, blank=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.CASCADE
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return (self.contenu_arabe or "")[:30]


class Evenement(models.Model):
    titre = models.CharField(max_length=30)
    description = models.TextField()
    date = models.DateField()
    date_debut = models.DateTimeField(null=True, blank=True)
    date_fin = models.DateTimeField(null=True, blank=True)
    timezone = models.CharField(max_length=50, null=True, blank=True)
    media= models.ImageField(upload_to='media_evenement/', null=True, blank=True)
    type = models.CharField(max_length=20)
    type_resource = models.CharField(max_length=10, null=True, blank=True)
    lien_resource = models.URLField(null=True, blank=True)
    fichier_resource = models.FileField(
        upload_to="resource_evenement/",
        storage=RawMediaCloudinaryStorage(),
        null=True,
        blank=True,
    )
    statut = models.CharField(max_length=20, default='active')
    visibilite = models.CharField(max_length=20, default='public')
    published_at = models.DateTimeField(null=True, blank=True)
    lieu_nom = models.CharField(max_length=100, null=True, blank=True)
    lieu_adresse = models.CharField(max_length=255, null=True, blank=True)
    lieu_lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    lieu_lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    #fichier = models.FileField(upload_to='media/')
    user = models.ForeignKey(settings.AUTH_USER_MODEL,null=True,on_delete=models.CASCADE)

    def __str__(self):
        date_affichage = self.date_debut.date() if self.date_debut else self.date
        return f"{self.titre}--{date_affichage}"


class EvenementPDF(models.Model):
    evenement = models.ForeignKey(
        Evenement, on_delete=models.CASCADE, related_name="pdfs"
    )
    fichier = models.FileField(
        upload_to="resource_evenement/",
        storage=RawMediaCloudinaryStorage(),
    )

    def __str__(self):
        return f"{self.evenement.titre}--PDF"


class InscriptionEvenement(models.Model):
    evenement = models.ForeignKey(
        Evenement, on_delete=models.CASCADE, related_name="inscriptions"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL
    )
    nom_complet = models.CharField(max_length=120, null=True, blank=True)
    email = models.EmailField(null=True, blank=True)
    telephone = models.CharField(max_length=30, null=True, blank=True)
    statut = models.CharField(max_length=20, default="confirmee")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["evenement", "user"],
                condition=models.Q(user__isnull=False),
                name="uniq_inscription_evenement_user",
            ),
            models.UniqueConstraint(
                fields=["evenement", "email"],
                condition=models.Q(user__isnull=True) & models.Q(email__isnull=False),
                name="uniq_inscription_evenement_email",
            ),
        ]

    def __str__(self):
        identite = self.email or getattr(self.user, "email", None) or str(self.user_id)
        return f"{self.evenement_id}--{identite}"


class RessourceIslamique(models.Model):
    TYPE_CHOICES = (
        ("article", "article"),
        ("pdf", "pdf"),
        ("video", "video"),
        ("audio", "audio"),
    )

    CATEGORIE_CHOICES = (
        ("tajwid", "tajwid"),
        ("fiqh", "fiqh"),
        ("aqida", "aqida"),
        ("hadith", "hadith"),
        ("coran", "coran"),
        ("general", "general"),
    )

    STATUT_CHOICES = (
        ("brouillon", "brouillon"),
        ("publie", "publie"),
        ("archive", "archive"),
    )

    titre = models.CharField(max_length=150)
    description = models.TextField(blank=True, default="")
    contenu = models.TextField(blank=True, default="")
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    categorie = models.CharField(
        max_length=20, choices=CATEGORIE_CHOICES, default="general"
    )
    url = models.URLField(null=True, blank=True)
    image_couverture = models.ImageField(
        upload_to="media_ressourceIslamique/couvertures/", null=True, blank=True
    )
    auteur_nom = models.CharField(max_length=120, null=True, blank=True)
    date_publication = models.DateTimeField(null=True, blank=True)
    duree_secondes = models.IntegerField(null=True, blank=True)
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default="publie")
    is_featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL
    )

    def __str__(self):
        return self.titre


class RessourceIslamiqueFile(models.Model):
    resource = models.ForeignKey(
        RessourceIslamique, on_delete=models.CASCADE, related_name="files"
    )
    fichier = models.FileField(
        upload_to="media_ressourceIslamique/fichiers/",
        storage=RawMediaCloudinaryStorage(),
    )
    label = models.CharField(max_length=120, null=True, blank=True)
    mime_type = models.CharField(max_length=120, null=True, blank=True)

    def __str__(self):
        return f"{self.resource_id}--file"


class Archive(models.Model):
    titre = models.CharField(max_length=30)
    contenu = models.TextField()
    type = models.CharField(max_length=20)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.CASCADE
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL,null=True,on_delete=models.CASCADE)
    def __str__(self):
        return self.titre


class GalerieMedia(models.Model):
    TYPE_CHOICES = (
        ("photo", "photo"),
        ("video", "video"),
    )

    titre = models.CharField(max_length=120)
    description = models.TextField(blank=True, default="")
    type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    image = models.ImageField(upload_to="media_galerie/images/", null=True, blank=True)
    video = models.FileField(
        upload_to="media_galerie/videos/",
        storage=VideoMediaCloudinaryStorage(),
        null=True,
        blank=True,
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)

    def __str__(self):
        return f"{self.titre}--{self.type}"


class PrayerTimeConfig(models.Model):
    city = models.CharField(max_length=120, default="Abidjan")
    country = models.CharField(max_length=120, default="Côte d'Ivoire")
    timezone = models.CharField(max_length=64, default="Africa/Abidjan")

    effective_date = models.DateField()

    fajr = models.CharField(max_length=5)
    dhuhr = models.CharField(max_length=5)
    asr = models.CharField(max_length=5)
    maghrib = models.CharField(max_length=5)
    isha = models.CharField(max_length=5)

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-effective_date", "-created_at"]

    def __str__(self):
        return f"{self.city} {self.effective_date}"


class PrayerSpace(models.Model):
    name = models.CharField(max_length=150)
    campus = models.CharField(max_length=150)
    location = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    capacity = models.PositiveIntegerField(null=True, blank=True)

    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    map_url = models.URLField(max_length=500, blank=True, default="")

    facilities = models.JSONField(default=list, blank=True)
    images = models.JSONField(default=list, blank=True)

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL
    )

    class Meta:
        ordering = ["campus", "name"]

    def __str__(self):
        return f"{self.name} ({self.campus})"
