import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { ToolbarModule } from 'primeng/toolbar';
import { Notificacao, Paginado } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { NotificacaoService } from '@/app/core/services/recursos.service';

@Component({
    selector: 'app-notificacoes',
    standalone: true,
    imports: [ToolbarModule, ButtonModule, PaginatorModule, RouterModule, DatePipe],
    template: `
        <div class="card">
            <p-toolbar styleClass="mb-6">
                <ng-template #start><h1 class="page-title">Notificações</h1></ng-template>
                <ng-template #end>
                    <p-button label="Marcar todas como lidas" icon="pi pi-check-square" severity="secondary" [outlined]="true" (onClick)="marcarTodas()" />
                </ng-template>
            </p-toolbar>

            <ul class="list-none p-0 m-0">
                @for (n of pagina()?.data ?? []; track n.id) {
                    <li class="flex items-center gap-4 py-4 border-b border-surface last:border-b-0" [class.opacity-60]="n.data_leitura">
                        <div class="flex items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-400/10 shrink-0" style="width: 2.75rem; height: 2.75rem">
                            <i class="pi {{ icone(n) }} text-yellow-500 text-xl!"></i>
                        </div>
                        <div class="grow">
                            <div class="font-medium" [class.font-bold]="!n.data_leitura">{{ n.titulo }}</div>
                            @if (n.dados?.['mensagem']) {
                                <div class="my-1 whitespace-pre-line">"{{ n.dados?.['mensagem'] }}"</div>
                            }
                            <div class="text-muted-color text-sm">{{ n.created_at | date: "dd/MM/yyyy 'às' HH:mm" }}</div>
                        </div>
                        @if (linkWhatsApp(n); as wa) {
                            <a [href]="wa" target="_blank" rel="noopener">
                                <p-button icon="pi pi-whatsapp" label="Responder" [outlined]="true" size="small" severity="success" />
                            </a>
                        }
                        @if (linkProfissional(n); as link) {
                            <p-button icon="pi pi-external-link" [text]="true" [rounded]="true" [routerLink]="link" ariaLabel="Abrir" />
                        }
                        @if (!n.data_leitura) {
                            <p-button label="Marcar como lida" [text]="true" size="small" (onClick)="marcar(n)" />
                        }
                    </li>
                } @empty {
                    <li class="text-center text-muted-color py-8">Nenhuma notificação.</li>
                }
            </ul>

            @if ((pagina()?.total ?? 0) > (pagina()?.per_page ?? 10)) {
                <p-paginator [rows]="pagina()!.per_page" [totalRecords]="pagina()!.total" [first]="(pagina()!.current_page - 1) * pagina()!.per_page" (onPageChange)="mudarPagina($event)" />
            }
        </div>
    `
})
export class Notificacoes implements OnInit {
    private service = inject(NotificacaoService);
    private notify = inject(NotifyService);

    pagina = signal<Paginado<Notificacao> | null>(null);

    ngOnInit(): void {
        this.carregar(1);
    }

    carregar(page: number): void {
        this.service.listar(page).subscribe({ next: (p) => this.pagina.set(p), error: (e) => this.notify.erro(e) });
    }

    mudarPagina(e: PaginatorState): void {
        this.carregar((e.page ?? 0) + 1);
    }

    marcar(n: Notificacao): void {
        this.service.marcarComoLida(n.id).subscribe({
            next: () => this.carregar(this.pagina()?.current_page ?? 1),
            error: (e) => this.notify.erro(e)
        });
    }

    marcarTodas(): void {
        this.service.marcarTodasComoLidas().subscribe({
            next: (r) => {
                this.notify.sucesso(r.message);
                this.carregar(1);
            },
            error: (e) => this.notify.erro(e)
        });
    }

    icone(n: Notificacao): string {
        if (n.tipo === 'aniversario') return 'pi-gift';
        return n.tipo.startsWith('whatsapp') ? 'pi-whatsapp' : 'pi-bell';
    }

    /** Abre uma conversa no WhatsApp da secretaria com quem deixou o recado. */
    linkWhatsApp(n: Notificacao): string | null {
        const telefone = String(n.dados?.['telefone'] ?? '').replace(/\D/g, '');
        return n.tipo.startsWith('whatsapp') && telefone ? `https://wa.me/${telefone}` : null;
    }

    linkProfissional(n: Notificacao): unknown[] | null {
        const id = n.dados?.['profissional_id'] ?? n.dados?.['id_profissional'];
        return id ? ['/profissionais', id] : null;
    }
}
