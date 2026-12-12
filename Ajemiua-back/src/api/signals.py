from django.db import transaction
from django.db.models.signals import post_delete, post_save, pre_save
from django.dispatch import receiver

from accounts.models import FcmDevice
from accounts.push import send_to_tokens

from .models import Actualite, ActualitePDF, Evenement, EvenementPDF, GalerieMedia, PrayerSpace, PrayerTimeConfig, RappelIslamique, RessourceIslamique, RessourceIslamiqueFile


def _delete_field_file(field_file):
    if not field_file:
        return
    name = getattr(field_file, "name", None)
    if not name:
        return
    try:
        field_file.delete(save=False)
    except Exception:
        return


def _send_broadcast_notification(*, title: str, body: str, url: str, data: dict):
    tokens = list(
        FcmDevice.objects.filter(is_active=True).values_list("token", flat=True)
    )
    try:
        _, _, invalid_tokens = send_to_tokens(
            tokens,
            title=title,
            body=body,
            url=url,
            data=data,
        )
    except Exception:
        return
    if invalid_tokens:
        FcmDevice.objects.filter(token__in=invalid_tokens).delete()


# @receiver(m2m_changed, sender=CustomUser.roles.through)
# def sync_user_role_table(sender, instance, action, pk_set, **kwargs):
#     """
#     Synchronise la table UserRole quand on assigne/désassigne des rôles via ManyToMany
#     """
#     if action == 'post_add':
#         # Quand des rôles sont ajoutés
#         from api.models import Role
#         for role_id in pk_set:
#             role = Role.objects.get(pk=role_id)
#             # Créer l'entrée UserRole si elle n'existe pas
#             UserRole.objects.get_or_create(
#                 user=instance,
#                 role=role
#             )
    
#     elif action == 'post_remove':
#         # Quand des rôles sont retirés
#         from api.models import Role
#         for role_id in pk_set:
#             role = Role.objects.get(pk=role_id)
#             # Supprimer l'entrée UserRole
#             UserRole.objects.filter(
#                 user=instance,
#                 role=role
#             ).delete()
    
#     elif action == 'post_clear':
#         # Quand tous les rôles sont retirés
#         UserRole.objects.filter(user=instance).delete()


@receiver(post_save, sender=Actualite)
def notify_actualite_created(sender, instance, created, **kwargs):
    if not created:
        return

    title = "Nouvelle actualité"
    body = getattr(instance, "titre", None) or "Une nouvelle actualité est disponible."
    url = "/actualites"

    def _send():
        tokens = list(FcmDevice.objects.filter(is_active=True).values_list("token", flat=True))
        try:
            _, _, invalid_tokens = send_to_tokens(
                tokens,
                title=title,
                body=body,
                url=url,
                data={"type": "actualite", "id": str(getattr(instance, "id", ""))},
            )
        except Exception:
            return
        if invalid_tokens:
            FcmDevice.objects.filter(token__in=invalid_tokens).delete()

    transaction.on_commit(_send)


@receiver(post_save, sender=Evenement)
def notify_evenement_created(sender, instance, created, **kwargs):
    if not created:
        return

    title = "Nouvel événement"
    body = getattr(instance, "titre", None) or "Un nouvel événement est disponible."
    url = f"/evenements#evt-{instance.id}"

    def _send():
        _send_broadcast_notification(
            title=title,
            body=body,
            url=url,
            data={"type": "evenement", "id": str(getattr(instance, "id", ""))},
        )

    transaction.on_commit(_send)


@receiver(post_save, sender=GalerieMedia)
def notify_galerie_created(sender, instance, created, **kwargs):
    if not created:
        return

    title = "Nouvelle galerie"
    body = getattr(instance, "titre", None) or "Un nouveau média a été ajouté à la galerie."
    url = f"/galerie#media-{instance.id}"

    def _send():
        _send_broadcast_notification(
            title=title,
            body=body,
            url=url,
            data={"type": "galerie", "id": str(getattr(instance, "id", ""))},
        )

    transaction.on_commit(_send)


@receiver(post_save, sender=RessourceIslamique)
def notify_ressource_created(sender, instance, created, **kwargs):
    if not created:
        return

    title = "Nouvelle ressource"
    body = getattr(instance, "titre", None) or "Une nouvelle ressource est disponible."
    url = "/resources"

    def _send():
        _send_broadcast_notification(
            title=title,
            body=body,
            url=url,
            data={"type": "ressource", "id": str(getattr(instance, "id", ""))},
        )

    transaction.on_commit(_send)


@receiver(post_save, sender=RappelIslamique)
def notify_rappel_created(sender, instance, created, **kwargs):
    if not created:
        return

    title = "Nouveau rappel"
    body = "Un nouveau rappel a été publié."
    url = "/"

    def _send():
        _send_broadcast_notification(
            title=title,
            body=body,
            url=url,
            data={"type": "rappel", "id": str(getattr(instance, "id", ""))},
        )

    transaction.on_commit(_send)


@receiver(post_save, sender=PrayerTimeConfig)
def notify_prayer_time_config_created(sender, instance, created, **kwargs):
    if not created:
        return

    if not getattr(instance, "is_active", False):
        return

    title = "Horaires de prières"
    body = "Les horaires de prières ont été mis à jour."
    url = "/prayer-spaces"

    def _send():
        _send_broadcast_notification(
            title=title,
            body=body,
            url=url,
            data={"type": "prayer_times", "id": str(getattr(instance, "id", ""))},
        )

    transaction.on_commit(_send)


@receiver(post_save, sender=PrayerSpace)
def notify_prayer_space_created(sender, instance, created, **kwargs):
    if not created:
        return

    if getattr(instance, "is_active", True) is False:
        return

    title = "Nouvel espace de prière"
    body = getattr(instance, "name", None) or "Un nouvel espace de prière est disponible."
    url = "/prayer-spaces"

    def _send():
        _send_broadcast_notification(
            title=title,
            body=body,
            url=url,
            data={"type": "prayer_space", "id": str(getattr(instance, "id", ""))},
        )

    transaction.on_commit(_send)


@receiver(pre_save, sender=Actualite)
def cleanup_actualite_files_on_update(sender, instance, **kwargs):
    if not instance or not getattr(instance, "pk", None):
        return
    try:
        old = Actualite.objects.get(pk=instance.pk)
    except Actualite.DoesNotExist:
        return
    if getattr(old, "media", None) and getattr(old.media, "name", None) != getattr(getattr(instance, "media", None), "name", None):
        _delete_field_file(old.media)
    if getattr(old, "fichier_resource", None) and getattr(old.fichier_resource, "name", None) != getattr(getattr(instance, "fichier_resource", None), "name", None):
        _delete_field_file(old.fichier_resource)


@receiver(post_delete, sender=Actualite)
def cleanup_actualite_files_on_delete(sender, instance, **kwargs):
    _delete_field_file(getattr(instance, "media", None))
    _delete_field_file(getattr(instance, "fichier_resource", None))


@receiver(pre_save, sender=ActualitePDF)
def cleanup_actualite_pdf_on_update(sender, instance, **kwargs):
    if not instance or not getattr(instance, "pk", None):
        return
    try:
        old = ActualitePDF.objects.get(pk=instance.pk)
    except ActualitePDF.DoesNotExist:
        return
    if getattr(old, "fichier", None) and getattr(old.fichier, "name", None) != getattr(getattr(instance, "fichier", None), "name", None):
        _delete_field_file(old.fichier)


@receiver(post_delete, sender=ActualitePDF)
def cleanup_actualite_pdf_on_delete(sender, instance, **kwargs):
    _delete_field_file(getattr(instance, "fichier", None))


@receiver(pre_save, sender=Evenement)
def cleanup_evenement_files_on_update(sender, instance, **kwargs):
    if not instance or not getattr(instance, "pk", None):
        return
    try:
        old = Evenement.objects.get(pk=instance.pk)
    except Evenement.DoesNotExist:
        return
    if getattr(old, "media", None) and getattr(old.media, "name", None) != getattr(getattr(instance, "media", None), "name", None):
        _delete_field_file(old.media)
    if getattr(old, "fichier_resource", None) and getattr(old.fichier_resource, "name", None) != getattr(getattr(instance, "fichier_resource", None), "name", None):
        _delete_field_file(old.fichier_resource)


@receiver(post_delete, sender=Evenement)
def cleanup_evenement_files_on_delete(sender, instance, **kwargs):
    _delete_field_file(getattr(instance, "media", None))
    _delete_field_file(getattr(instance, "fichier_resource", None))


@receiver(pre_save, sender=EvenementPDF)
def cleanup_evenement_pdf_on_update(sender, instance, **kwargs):
    if not instance or not getattr(instance, "pk", None):
        return
    try:
        old = EvenementPDF.objects.get(pk=instance.pk)
    except EvenementPDF.DoesNotExist:
        return
    if getattr(old, "fichier", None) and getattr(old.fichier, "name", None) != getattr(getattr(instance, "fichier", None), "name", None):
        _delete_field_file(old.fichier)


@receiver(post_delete, sender=EvenementPDF)
def cleanup_evenement_pdf_on_delete(sender, instance, **kwargs):
    _delete_field_file(getattr(instance, "fichier", None))


@receiver(pre_save, sender=RessourceIslamique)
def cleanup_ressource_islamique_files_on_update(sender, instance, **kwargs):
    if not instance or not getattr(instance, "pk", None):
        return
    try:
        old = RessourceIslamique.objects.get(pk=instance.pk)
    except RessourceIslamique.DoesNotExist:
        return
    if getattr(old, "image_couverture", None) and getattr(old.image_couverture, "name", None) != getattr(getattr(instance, "image_couverture", None), "name", None):
        _delete_field_file(old.image_couverture)


@receiver(post_delete, sender=RessourceIslamique)
def cleanup_ressource_islamique_files_on_delete(sender, instance, **kwargs):
    _delete_field_file(getattr(instance, "image_couverture", None))


@receiver(pre_save, sender=RessourceIslamiqueFile)
def cleanup_ressource_islamique_file_on_update(sender, instance, **kwargs):
    if not instance or not getattr(instance, "pk", None):
        return
    try:
        old = RessourceIslamiqueFile.objects.get(pk=instance.pk)
    except RessourceIslamiqueFile.DoesNotExist:
        return
    if getattr(old, "fichier", None) and getattr(old.fichier, "name", None) != getattr(getattr(instance, "fichier", None), "name", None):
        _delete_field_file(old.fichier)


@receiver(post_delete, sender=RessourceIslamiqueFile)
def cleanup_ressource_islamique_file_on_delete(sender, instance, **kwargs):
    _delete_field_file(getattr(instance, "fichier", None))


@receiver(pre_save, sender=GalerieMedia)
def cleanup_galerie_media_files_on_update(sender, instance, **kwargs):
    if not instance or not getattr(instance, "pk", None):
        return
    try:
        old = GalerieMedia.objects.get(pk=instance.pk)
    except GalerieMedia.DoesNotExist:
        return
    if getattr(old, "image", None) and getattr(old.image, "name", None) != getattr(getattr(instance, "image", None), "name", None):
        _delete_field_file(old.image)
    if getattr(old, "video", None) and getattr(old.video, "name", None) != getattr(getattr(instance, "video", None), "name", None):
        _delete_field_file(old.video)


@receiver(post_delete, sender=GalerieMedia)
def cleanup_galerie_media_files_on_delete(sender, instance, **kwargs):
    _delete_field_file(getattr(instance, "image", None))
    _delete_field_file(getattr(instance, "video", None))


# @receiver(post_save, sender=Evenement)
# def notify_evenement_created(sender, instance, created, **kwargs):
#     if not created:
#         return

#     if getattr(instance, "visibilite", None) and instance.visibilite != "public":
#         return
#     if getattr(instance, "statut", None) and instance.statut != "active":
#         return

#     title = "Nouvel événement"
#     body = getattr(instance, "titre", None) or "Un nouvel événement est disponible."
#     url = f"/evenements#evt-{instance.id}"

#     def _send():
#         send_broadcast_notification(title=title, body=body, url=url, data={"type": "evenement", "id": instance.id})

#     transaction.on_commit(_send)


# @receiver(post_save, sender=GalerieMedia)
# def notify_galerie_created(sender, instance, created, **kwargs):
#     if not created:
#         return

#     title = "Nouvelle galerie"
#     body = getattr(instance, "titre", None) or "Un nouveau média a été ajouté à la galerie."
#     url = f"/galerie#media-{instance.id}"

#     def _send():
#         send_broadcast_notification(title=title, body=body, url=url, data={"type": "galerie", "id": instance.id})

#     transaction.on_commit(_send)


# @receiver(post_save, sender=RessourceIslamique)
# def notify_ressource_created(sender, instance, created, **kwargs):
#     if not created:
#         return

#     if getattr(instance, "statut", None) != "publie":
#         return

#     title = "Nouvelle ressource"
#     body = getattr(instance, "titre", None) or "Une nouvelle ressource est disponible."

#     def _send():
#         send_broadcast_notification(title=title, body=body, url="/resources", data={"type": "ressource", "id": instance.id})

#     transaction.on_commit(_send)


# @receiver(post_save, sender=PrayerTimeConfig)
# def notify_prayer_time_config_created(sender, instance, created, **kwargs):
#     if not created:
#         return

#     if not getattr(instance, "is_active", False):
#         return

#     title = "Horaires de prières"
#     body = "Les horaires de prières ont été mis à jour."

#     def _send():
#         send_broadcast_notification(title=title, body=body, url="/prayer-spaces", data={"type": "prayer_times", "id": instance.id})

#     transaction.on_commit(_send)


# @receiver(post_save, sender=PrayerSpace)
# def notify_prayer_space_created(sender, instance, created, **kwargs):
#     if not created:
#         return

#     if getattr(instance, "is_active", True) is False:
#         return

#     title = "Nouvel espace de prière"
#     body = getattr(instance, "name", None) or "Un nouvel espace de prière est disponible."

#     def _send():
#         send_broadcast_notification(title=title, body=body, url="/prayer-spaces", data={"type": "prayer_space", "id": instance.id})

#     transaction.on_commit(_send)


# @receiver(post_save, sender=RappelIslamique)
# def notify_rappel_created(sender, instance, created, **kwargs):
#     if not created:
#         return

#     title = "Nouveau rappel"
#     body = "Un nouveau rappel a été publié."

#     def _send():
#         send_broadcast_notification(title=title, body=body, url="/", data={"type": "rappel", "id": instance.id})

#     transaction.on_commit(_send)

