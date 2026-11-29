import { HttpErrorResponse } from '@angular/common/http';

/** Date -> 'YYYY-MM-DD' (sem conversão de fuso). */
export function toApiDate(d: Date | null | undefined): string | null {
    if (!d) return null;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Date + 'HH:mm' -> 'YYYY-MM-DD HH:mm:00' (horário local, como a API grava). */
export function toApiDateTime(d: Date | null | undefined, hora: string | null | undefined): string | null {
    const data = toApiDate(d);
    return data && hora ? `${data} ${hora}:00` : null;
}

/** 'YYYY-MM-DD' ou 'YYYY-MM-DD HH:mm:ss' -> Date local. */
export function fromApiDate(value: string | null | undefined): Date | null {
    if (!value) return null;
    const [data, hora = '00:00:00'] = value.replace('T', ' ').split(' ');
    const [y, m, d] = data.split('-').map(Number);
    const [h, min] = hora.split(':').map(Number);
    return new Date(y, m - 1, d, h || 0, min || 0);
}

/** Idade em anos a partir da data de nascimento. */
export function idade(nascimento: string | null | undefined): number | null {
    const d = fromApiDate(nascimento);
    if (!d) return null;
    const hoje = new Date();
    let anos = hoje.getFullYear() - d.getFullYear();
    if (hoje.getMonth() < d.getMonth() || (hoje.getMonth() === d.getMonth() && hoje.getDate() < d.getDate())) anos--;
    return anos;
}

/** Extrai a mensagem principal e os erros por campo de uma resposta da API. */
export function errosDaApi(err: unknown): { mensagem: string; campos: Record<string, string> } {
    const campos: Record<string, string> = {};
    let mensagem = 'Não foi possível concluir a operação. Tente novamente.';

    if (err instanceof HttpErrorResponse) {
        if (err.status === 0) {
            mensagem = 'Sem conexão com o servidor.';
        } else if (err.error?.errors) {
            Object.entries(err.error.errors as Record<string, string[]>).forEach(([campo, msgs]) => (campos[campo] = msgs[0]));
            mensagem = Object.values(campos)[0] ?? err.error.message;
        } else if (err.error?.message) {
            mensagem = err.error.message;
        }
    }
    return { mensagem, campos };
}
