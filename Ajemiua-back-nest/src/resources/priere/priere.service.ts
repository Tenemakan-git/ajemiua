import { Injectable } from '@nestjs/common';
import { AuthenticatedUser, peut } from 'src/auth/types/authenticated-user';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type {
  EspacePriere,
  HorairesPriere,
  Prisma,
} from 'src/generated/prisma/client';
import { PushService } from 'src/infrastructure/push/push.service';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { ErreurChamps, introuvable } from 'src/shared/errors';
import { num, numOuNull } from 'src/shared/utils/id';
import {
  decimal,
  fuseauValide,
  iso,
  jour,
  versJour,
} from 'src/shared/utils/temps';
import {
  CreerEspaceDto,
  CreerHorairesDto,
  ModifierEspaceDto,
  ModifierHorairesDto,
} from './dto/priere.dto';

const versHorairesApi = (p: HorairesPriere) => ({
  id: num(p.id),
  city: p.city,
  country: p.country,
  timezone: p.timezone,
  effective_date: jour(p.effectiveDate),
  fajr: p.fajr,
  dhuhr: p.dhuhr,
  asr: p.asr,
  maghrib: p.maghrib,
  isha: p.isha,
  fajr_iqama: p.fajrIqama,
  dhuhr_iqama: p.dhuhrIqama,
  asr_iqama: p.asrIqama,
  maghrib_iqama: p.maghribIqama,
  isha_iqama: p.ishaIqama,
  jumua: p.jumua,
  adhan_prieres: p.adhanPrieres,
  methode_calcul: p.methodeCalcul,
  is_active: p.isActive,
  created_at: iso(p.createdAt),
  updated_at: iso(p.updatedAt),
});

const versEspaceApi = (s: EspacePriere) => ({
  id: num(s.id),
  name: s.name,
  campus: s.campus,
  location: s.location,
  description: s.description,
  capacity: s.capacity,
  latitude: decimal(s.latitude),
  longitude: decimal(s.longitude),
  map_url: s.mapUrl,
  facilities: s.facilities ?? [],
  images: s.images ?? [],
  is_active: s.isActive,
  created_at: iso(s.createdAt),
  updated_at: iso(s.updatedAt),
  user: numOuNull(s.utilisateurId),
});

const PRIERES = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const ORDRE_HORAIRES: Prisma.HorairesPriereOrderByWithRelationInput[] = [
  { effectiveDate: 'desc' },
  { createdAt: 'desc' },
];

/** Horaires de prière (adhan joué par le site) et espaces de prière du campus. */
@Injectable()
export class PriereService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
  ) {}

  // ---------------------------------------------------------------- horaires

  async listerHoraires(user: AuthenticatedUser | null) {
    const where = peut(user, PermissionCodes.prayerTimes.read)
      ? {}
      : { isActive: true };
    return (
      await this.prisma.horairesPriere.findMany({
        where,
        orderBy: ORDRE_HORAIRES,
      })
    ).map(versHorairesApi);
  }

  /** Configuration active la plus récente, ou `{}`. */
  async horairesActuels() {
    const p = await this.prisma.horairesPriere.findFirst({
      where: { isActive: true },
      orderBy: ORDRE_HORAIRES,
    });
    return p ? versHorairesApi(p) : {};
  }

  private async horaires(id: number) {
    const p = await this.prisma.horairesPriere.findUnique({ where: { id } });
    if (!p) throw introuvable();
    return p;
  }

  async detailHoraires(id: number, user: AuthenticatedUser | null) {
    const p = await this.horaires(id);
    if (!p.isActive && !peut(user, PermissionCodes.prayerTimes.read))
      throw introuvable();
    return versHorairesApi(p);
  }

  async enregistrerHoraires(
    id: number | null,
    dto: ModifierHorairesDto | CreerHorairesDto,
  ) {
    if (dto.timezone && !fuseauValide(dto.timezone))
      throw new ErreurChamps({ timezone: 'Fuseau horaire inconnu.' });
    if (
      dto.adhan_prieres !== undefined &&
      !dto.adhan_prieres.every((x) => PRIERES.includes(String(x)))
    )
      throw new ErreurChamps({
        adhan_prieres: `Valeurs possibles : ${PRIERES.join(', ')}.`,
      });
    if (id !== null) await this.horaires(id);
    const donnees = {
      city: dto.city,
      country: dto.country,
      timezone: dto.timezone,
      effectiveDate: dto.effective_date
        ? versJour(dto.effective_date)
        : undefined,
      fajr: dto.fajr,
      dhuhr: dto.dhuhr,
      asr: dto.asr,
      maghrib: dto.maghrib,
      isha: dto.isha,
      fajrIqama: dto.fajr_iqama,
      dhuhrIqama: dto.dhuhr_iqama,
      asrIqama: dto.asr_iqama,
      maghribIqama: dto.maghrib_iqama,
      ishaIqama: dto.isha_iqama,
      jumua: dto.jumua,
      adhanPrieres: dto.adhan_prieres?.map(String),
      methodeCalcul: dto.methode_calcul,
      isActive: dto.is_active,
    };
    if (id !== null)
      return versHorairesApi(
        await this.prisma.horairesPriere.update({
          where: { id },
          data: donnees,
        }),
      );

    const c = dto as CreerHorairesDto;
    const cree = await this.prisma.horairesPriere.create({
      data: {
        ...donnees,
        effectiveDate: versJour(c.effective_date),
        fajr: c.fajr,
        dhuhr: c.dhuhr,
        asr: c.asr,
        maghrib: c.maghrib,
        isha: c.isha,
      },
    });
    if (cree.isActive) {
      this.push.notifierEnArrierePlan(
        'Horaires de prières',
        'Les horaires de prières ont été mis à jour.',
        '/prayer-spaces',
        {
          type: 'prayer_times',
          id: String(cree.id),
        },
      );
    }
    return versHorairesApi(cree);
  }

  async supprimerHoraires(id: number) {
    await this.horaires(id);
    await this.prisma.horairesPriere.delete({ where: { id } });
  }

  // ----------------------------------------------------------------- espaces

  async listerEspaces(user: AuthenticatedUser | null) {
    const where = peut(user, PermissionCodes.prayerSpaces.read)
      ? {}
      : { isActive: true };
    const espaces = await this.prisma.espacePriere.findMany({
      where,
      orderBy: [{ campus: 'asc' }, { name: 'asc' }],
    });
    return espaces.map(versEspaceApi);
  }

  private async espace(id: number) {
    const s = await this.prisma.espacePriere.findUnique({ where: { id } });
    if (!s) throw introuvable();
    return s;
  }

  async detailEspace(id: number, user: AuthenticatedUser | null) {
    const s = await this.espace(id);
    if (!s.isActive && !peut(user, PermissionCodes.prayerSpaces.read))
      throw introuvable();
    return versEspaceApi(s);
  }

  async enregistrerEspace(
    id: number | null,
    dto: ModifierEspaceDto | CreerEspaceDto,
    auteurId?: number,
  ) {
    if (id !== null) await this.espace(id);
    const donnees = {
      name: dto.name,
      campus: dto.campus,
      location: dto.location,
      description: dto.description,
      capacity: dto.capacity,
      latitude: dto.latitude,
      longitude: dto.longitude,
      mapUrl: dto.map_url,
      facilities: dto.facilities as Prisma.InputJsonValue | undefined,
      images: dto.images as Prisma.InputJsonValue | undefined,
      isActive: dto.is_active,
    };
    if (id !== null)
      return versEspaceApi(
        await this.prisma.espacePriere.update({ where: { id }, data: donnees }),
      );

    const c = dto as CreerEspaceDto;
    const cree = await this.prisma.espacePriere.create({
      data: {
        ...donnees,
        name: c.name,
        campus: c.campus,
        location: c.location,
        utilisateurId: auteurId,
      },
    });
    if (cree.isActive) {
      this.push.notifierEnArrierePlan(
        'Nouvel espace de prière',
        cree.name || 'Un nouvel espace de prière est disponible.',
        '/prayer-spaces',
        {
          type: 'prayer_space',
          id: String(cree.id),
        },
      );
    }
    return versEspaceApi(cree);
  }

  async supprimerEspace(id: number) {
    await this.espace(id);
    await this.prisma.espacePriere.delete({ where: { id } });
  }
}
