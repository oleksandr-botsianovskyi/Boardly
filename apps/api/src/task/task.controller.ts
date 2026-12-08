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
import { TaskService } from './task.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { MoveTaskDto } from './dto/move-task.dto.js';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Tasks')
@ApiCookieAuth('accessToken')
@UseGuards(JwtAuthGuard)
@Controller('board/:boardId/columns/:columnId/tasks')
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Param('boardId', new ParseUUIDPipe({ version: 'all' })) boardId: string,
    @Param('columnId', new ParseUUIDPipe({ version: 'all' }))
    columnId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.taskService.create(req.user.id, boardId, columnId, dto);
  }

  @Get()
  findAll(
    @Req() req: AuthenticatedRequest,
    @Param('boardId', new ParseUUIDPipe({ version: 'all' })) boardId: string,
    @Param(
      'columnId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    columnId: string,
  ) {
    return this.taskService.findAll(req.user.id, boardId, columnId);
  }

  @Get(':taskId')
  findOne(
    @Req() req: AuthenticatedRequest,
    @Param(
      'boardId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    boardId: string,
    @Param(
      'columnId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    columnId: string,
    @Param(
      'taskId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    taskId: string,
  ) {
    return this.taskService.findOne(req.user.id, boardId, columnId, taskId);
  }

  @Patch(':taskId')
  update(
    @Req() req: AuthenticatedRequest,
    @Param(
      'boardId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    boardId: string,
    @Param(
      'columnId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    columnId: string,
    @Param(
      'taskId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.taskService.update(req.user.id, boardId, columnId, taskId, dto);
  }

  @Patch(':taskId/move')
  move(
    @Req() req: AuthenticatedRequest,
    @Param(
      'boardId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    boardId: string,
    @Param(
      'columnId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    columnId: string,
    @Param(
      'taskId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    taskId: string,
    @Body() dto: MoveTaskDto,
  ) {
    return this.taskService.move(req.user.id, boardId, columnId, taskId, dto);
  }

  @Delete(':taskId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Req() req: AuthenticatedRequest,
    @Param(
      'boardId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    boardId: string,
    @Param(
      'columnId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    columnId: string,
    @Param(
      'taskId',
      new ParseUUIDPipe({
        version: 'all',
      }),
    )
    taskId: string,
  ) {
    return this.taskService.remove(req.user.id, boardId, columnId, taskId);
  }
}
