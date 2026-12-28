import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// Só admin entra nas telas de usuários. A API também recusa (403); aqui é só a tela.
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.ehAdmin() ? true : inject(Router).createUrlTree(['/']);
};
