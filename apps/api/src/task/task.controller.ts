import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/types/authenticated-request.js';
import { TaskService } from './task.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';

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
}
