import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { Permissions } from 'src/shared/decorators/route-access.decorator';
import { JournalService } from './journal.service';

@ApiTags("Journal d'activité")
@ApiBearerAuth()
@Controller('api/journal')
export class JournalController {
  constructor(private readonly service: JournalService) {}

  /** Actions du bureau, les plus récentes d'abord (30 par page). */
  @Permissions(PermissionCodes.journal.read)
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'module', required: false, example: 'news' })
  @Get()
  lister(@Query('page') page?: string, @Query('module') module?: string) {
    return this.service.lister({ page, module });
  }
}
