import { inject, Injectable } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { errosDaApi } from './utils';

/**
 * Atalhos para toasts e confirmações. O <p-toast> e o <p-confirmdialog>
 * ficam no AppComponent, então qualquer tela pode usar.
 */
@Injectable({ providedIn: 'root' })
export class NotifyService {
    private messages = inject(MessageService);
    private confirmation = inject(ConfirmationService);

    sucesso(detail: string): void {
        this.messages.add({ severity: 'success', summary: 'Sucesso', detail, life: 3000 });
    }

    erro(err: unknown): void {
        const detail = typeof err === 'string' ? err : errosDaApi(err).mensagem;
        this.messages.add({ severity: 'error', summary: 'Erro', detail, life: 5000 });
    }

    confirmar(mensagem: string, aceitar: () => void, opts: { titulo?: string; perigo?: boolean; rotulo?: string } = {}): void {
        this.confirmation.confirm({
            header: opts.titulo ?? 'Confirmação',
            message: mensagem,
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: opts.rotulo ?? 'Sim',
            rejectLabel: 'Cancelar',
            acceptButtonProps: { severity: opts.perigo ? 'danger' : 'primary' },
            rejectButtonProps: { severity: 'secondary', outlined: true },
            accept: aceitar
        });
    }
}
