import { Body, Controller, Headers, ParseUUIDPipe, Post } from '@nestjs/common';
import { AdminService } from './admin.service';
import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOperation,
} from '@nestjs/swagger';
import { Role } from '@/generated/prisma/enums';
import { Roles } from '@/auth/decorators/roles.decorator';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { DepositResponseDto } from './dto/deposit-response.dto';
import { ApiSuccessResponse } from '@/common/decorators/api-success-response.decorator';
import { CurrentUser } from '@/auth/decorators/current-user.decorator';
import { IdempotencyKey } from '@/common/decorators/idempotency-key.decorator';

@Controller('admin')
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('deposits')
  @ApiOperation({ summary: 'Deposit to a user' })
  @ApiBody({ type: CreateDepositDto })
  @ApiBearerAuth('access-token')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'UUID v4, gernerated by the client for each deposit',
  })
  @ApiSuccessResponse(DepositResponseDto)
  async deposits(
    @Body() dto: CreateDepositDto,
    @IdempotencyKey(new ParseUUIDPipe({ version: '4' }))
    idempotencyKey: string,
    @CurrentUser('id') adminId: string,
  ): Promise<DepositResponseDto> {
    return this.adminService.deposits(dto, idempotencyKey, adminId);
  }
}
