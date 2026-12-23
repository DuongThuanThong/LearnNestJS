import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Logger } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable } from "rxjs";
import { ROLES_KEY } from "../decorators/roles.decorator.js";
import { Role } from "@prisma/client";

@Injectable()
export class RoleGuard implements CanActivate {
   private readonly logger = new Logger(RoleGuard.name);
  constructor(private reflector: Reflector) { }
  
  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
      this.logger.log(`${requiredRoles?.length}`)
      this.logger.log(`${requiredRoles}`)
    if (!requiredRoles?.length) return true;

     const req = context.switchToHttp().getRequest();
     this.logger.log(`req.user = ${req.user} and req.auth?.user = ${req.auth?.user}`)
    const user = req.user ?? req.auth?.user;
      this.logger.log(`req = ${req} and user = ${user}`)
     if (!user || !requiredRoles.includes(user.role)) {
      
      throw new ForbiddenException('Insufficient role');
    }
    return true;
  }
}