import { Component } from '@angular/core';

@Component({
    standalone: true,
    selector: 'app-footer',
    template: `<div class="layout-footer">Projeto Social Graça em Movimento · {{ ano }}</div>`
})
export class AppFooter {
    ano = new Date().getFullYear();
}
