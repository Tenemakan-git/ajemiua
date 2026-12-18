import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AppConfig } from 'src/config/app-config.service';
import { RolesModule } from 'src/resources/roles/roles.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JetonsService } from './jetons.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PassportModule,
    RolesModule,
    JwtModule.registerAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({
        secret: config.jwt.secret,
        signOptions: { algorithm: 'HS256' },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JetonsService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
