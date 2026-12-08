import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/types/authenticated-request.js';
import { ColumnService } from './column.service.js';
import { CreateColumnDto } from './dto/create-column.dto.js';
import { UpdateColumnDto } from './dto/update-column.dto.js';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Columns')
@ApiCookieAuth('accessToken')
@UseGuards(JwtAuthGuard)
@Controller('board/:boardId/columns')
export class ColumnController {
  constructor(private readonly columnService: ColumnService) {}

  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Param('boardId', new ParseUUIDPipe({ version: 'all' })) boardId: string,
    @Body() dto: CreateColumnDto,
  ) {
    return this.columnService.create(req.user.id, boardId, dto);
  }

  @Get()
  findAll(
    @Req() req: AuthenticatedRequest,
    @Param('boardId', new ParseUUIDPipe({ version: 'all' })) boardId: string,
  ) {
    return this.columnService.findAll(req.user.id, boardId);
  }

  @Get(':columnId')
  findOne(
    @Req() req: AuthenticatedRequest,
    @Param('boardId', new ParseUUIDPipe({ version: 'all' })) boardId: string,
    @Param('columnId', new ParseUUIDPipe({ version: 'all' }))
    columnId: string,
  ) {
    return this.columnService.findOne(req.user.id, boardId, columnId);
  }

  @Patch(':columnId')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('boardId', new ParseUUIDPipe({ version: 'all' })) boardId: string,
    @Param('columnId', new ParseUUIDPipe({ version: 'all' }))
    columnId: string,
    @Body() dto: UpdateColumnDto,
  ) {
    return this.columnService.update(req.user.id, boardId, columnId, dto);
  }

  @Delete(':columnId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('boardId', new ParseUUIDPipe({ version: 'all' })) boardId: string,
    @Param('columnId', new ParseUUIDPipe({ version: 'all' }))
    columnId: string,
  ) {
    return this.columnService.remove(req.user.id, boardId, columnId);
  }
}
