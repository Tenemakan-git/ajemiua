from django.urls import path
from rest_framework import routers

from .views import RoleViewSet, PermissionViewSet, RolePermissionViewSet, ActualiteViewSet, EvenementViewSet, InscriptionEvenementViewSet, ArchiveViewSet, RappelIslamiqueViewSet, RessourceIslamiqueViewSet, UserRoleViewSet, GalerieMediaViewSet, PrayerTimeConfigViewSet, PrayerSpaceViewSet, DashboardStatsViewSet

router = routers.DefaultRouter()


#route pour les roles here
router.register('roles',RoleViewSet)
router.register('permissions', PermissionViewSet)
router.register('role-permissions', RolePermissionViewSet)
router.register('actualites',ActualiteViewSet)
router.register('evenements',EvenementViewSet)
router.register('inscriptions-evenement',InscriptionEvenementViewSet)
router.register('archives',ArchiveViewSet)
router.register('rappel-islamique',RappelIslamiqueViewSet)
router.register('ressourceislamique',RessourceIslamiqueViewSet)
router.register('userroles',UserRoleViewSet)
router.register('galerie', GalerieMediaViewSet)
router.register('prayer-times', PrayerTimeConfigViewSet)
router.register('prayer-spaces', PrayerSpaceViewSet)
router.register('dashboard-stats', DashboardStatsViewSet, basename='dashboard-stats')
