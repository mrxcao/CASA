import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

// Tela provisória para as seções do menu que ainda não têm cadastro.
@Component({
  selector: 'app-em-breve',
  templateUrl: './em-breve.component.html',
})
export class EmBreveComponent {
  protected readonly titulo = inject(ActivatedRoute).snapshot.data['titulo'] as string;
}
