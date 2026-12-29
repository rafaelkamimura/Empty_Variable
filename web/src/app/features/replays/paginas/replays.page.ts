import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from "@angular/core";
import { DOCUMENT } from "@angular/common";
import { ActivatedRoute, Router } from "@angular/router";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/erro";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { SkeletonComponent } from "../../../shared/ui/skeleton/skeleton.component";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import { ReplaysApi } from "../data/replays.api";
import {
  type Detalhes,
  type Marcador,
  type Acesso,
  type Replay,
  type Resumo,
  titulo,
  tempo,
} from "../data/analise";
import { AnaliseComponent } from "../componentes/analise.component";

@Component({
  selector: "app-replays-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CampoComponent,
    CampoControleDirective,
    AnaliseComponent,
    PaginaComponent,
    BotaoComponent,
    CartaoComponent,
    AvisoComponent,
    SkeletonComponent,
    VazioComponent,
  ],
  templateUrl: "./replays.page.html",
  styleUrl: "./replays.page.scss",
})
export class ReplaysPage {
  private readonly router = inject(Router);
  private readonly documento = inject(DOCUMENT);
  private readonly rota = inject(ActivatedRoute).snapshot;
  readonly direto = this.rota.paramMap.get("replayId");
  readonly inicio = this.direto ? Number(this.rota.queryParamMap.get("ms")) || 0 : 0;
  readonly favoritos = signal(false);
  readonly filtros = signal({ q: "", instancia: "", data: "" });
  dia() {
    const data = this.filtros().data;
    if (!data) return "";
    const dia = new Date(data);
    return [
      dia.getFullYear(),
      String(dia.getMonth() + 1).padStart(2, "0"),
      String(dia.getDate()).padStart(2, "0"),
    ].join("-");
  }
  readonly ordem = signal("recentes");
  private espera?: number;
  private consulta = 0;
  resultado(r: Replay | Resumo) {
    return r.resultado || (r.abatido ? "Vitória" : "");
  }
  filtrar(q: string, instancia: string, dia: string, automatico = false) {
    this.filtros.set({
      q,
      instancia,
      data: dia ? new Date(dia + "T00:00:00").toISOString() : "",
    });
    window.clearTimeout(this.espera);
    if (automatico) {
      this.consulta++;
      this.espera = window.setTimeout(() => void this.carregar(), 300);
    } else void this.carregar();
  }
  async editar(id: string, dados: Detalhes) {
    this.enviando.set(true);
    await this.acao.executar(async () => {
      const atualizado = await this.api.detalhes(id, dados);
      this.atual.update((r) => r && { ...r, ...atualizado });
    }, "Dados atualizados");
    this.enviando.set(false);
  }
  async preferir(id: string, dados: { favorito?: boolean; marcadores?: Marcador[] }) {
    if (this.enviando()) return;
    this.enviando.set(true);
    const ok = await this.acao.executar(
      async () => {
        const atualizado = await this.api.preferencias(id, dados);
        if (this.atual()) this.atual.update((r) => r && { ...r, ...atualizado });
        else this.lista.update((lista) => lista.map((r) => (r.id === id ? { ...r, ...atualizado } : r)));
      },
      dados.marcadores
        ? "Marcadores atualizados"
        : dados.favorito
          ? "Adicionado aos favoritos"
          : "Removido dos favoritos",
    );
    if (ok && !this.atual() && this.favoritos() && !dados.favorito)
      await this.carregar(this.lista().length === 1 ? Math.max(0, this.pagina() - 1) : this.pagina());
    this.enviando.set(false);
  }
  marcar(marcadores: Marcador[]) {
    const acesso = this.salvo();
    if (acesso) void this.preferir(acesso.id, { marcadores });
  }
  compartilhar(ms: number) {
    const acesso = this.salvo();
    if (acesso) void this.copiar(acesso, ms);
  }
  readonly manual = signal<{ id: string; url: string } | null>(null);
  private api = inject(ReplaysApi);
  private acao = inject(Acao);
  private confirmar = inject(Confirmacao);
  readonly lista = signal<Resumo[]>([]);
  readonly atual = signal<Replay | null>(null);
  readonly salvo = signal<Acesso | null>(null);
  readonly publicar = signal(true);
  readonly liberarOriginal = signal(true);
  readonly meus = signal(false);
  readonly erro = signal("");
  readonly lendo = signal(false);
  readonly abrindo = signal(false);
  readonly enviando = signal(false);
  readonly pagina = signal(0);
  readonly titulo = titulo;
  readonly tempo = tempo;
  private arquivoLocal?: File;
  async baixar(id: string, r: Replay | Resumo) {
    this.enviando.set(true);
    try {
      const blob = await this.api.baixar(id);
      const link = this.documento.createElement("a");
      link.href = URL.createObjectURL(blob);
      const nome = r.identidade?.arquivo;
      link.download = nome && /\.rrf$/i.test(nome) ? nome : "replay-" + id + ".rrf";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch {
      this.acao.avisar("Download indisponível. Confira se o original ainda está compartilhado.");
    } finally {
      this.enviando.set(false);
    }
  }
  async anexar(id: string, input: HTMLInputElement) {
    const arquivo = input.files?.[0] ?? this.arquivoLocal;
    input.value = "";
    if (!arquivo) {
      input.click();
      return;
    }
    if (!/\.rrf$/i.test(arquivo.name) || arquivo.size > 32 * 1024 * 1024) {
      this.acao.avisar("Escolha um arquivo .rrf de até 32 MB.");
      return;
    }
    this.enviando.set(true);
    await this.acao.executar(() => this.enviarOriginal(id, arquivo), "Original anexado");
    this.enviando.set(false);
  }
  private async enviarOriginal(id: string, arquivo: File) {
    const original = await this.api.anexar(id, arquivo);
    this.atual.update((r) => r && { ...r, original });
    this.arquivoLocal = undefined;
    this.erro.set("");
  }
  async permitirDownload(id: string, liberar: boolean) {
    if (
      liberar &&
      !(await this.confirmar.perguntar({
        titulo: "Liberar download do original?",
        descricao:
          "Todos os usuários de Replays poderão baixar o .rrf completo. Ele pode incluir conversas e inventário. Bloquear depois não apaga cópias já baixadas.",
        confirmar: "Liberar download",
      }))
    )
      return;
    this.enviando.set(true);
    await this.acao.executar(
      async () => {
        const acesso = await this.api.acessoArquivo(id, liberar);
        this.atual.update((r) => r && { ...r, ...acesso });
      },
      liberar ? "Download liberado" : "Download restrito a você",
    );
    this.enviando.set(false);
  }
  async removerOriginal(id: string) {
    if (
      !(await this.confirmar.perguntar({
        titulo: "Remover o arquivo do servidor?",
        descricao: "A análise e os marcadores serão mantidos. O arquivo do seu computador não será alterado.",
        confirmar: "Remover original",
        perigo: true,
      }))
    )
      return;
    this.enviando.set(true);
    await this.acao.executar(async () => {
      await this.api.removerArquivo(id);
      this.atual.update((r) => r && { ...r, original: null, downloadPublico: false });
    }, "Original removido");
    this.enviando.set(false);
  }
  private worker?: Worker;
  private timer?: number;
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      window.clearTimeout(this.espera);
      this.cancelar();
    });
    void this.carregar(0, this.direto ?? undefined);
  }
  voltar() {
    if (this.direto) void this.router.navigateByUrl("/replays");
    else void this.carregar(this.pagina());
  }
  async copiar(acesso: Acesso, ms?: number) {
    if (!acesso.publico) return;
    const url = new URL(
      "replays/" + encodeURIComponent(acesso.id) + (ms === undefined ? "" : "?ms=" + ms),
      this.documento.baseURI,
    ).href;
    this.manual.set(null);
    try {
      await navigator.clipboard.writeText(url);
      this.acao.avisar("Link do replay copiado");
    } catch {
      this.manual.set({ id: acesso.id, url });
    }
  }
  descricao(r: Replay | Resumo) {
    return (
      (r.identidade?.arquivo ? r.identidade.arquivo + " · " : "") +
      (r.instancia ? r.instancia + " · " : r.chefe === 20994 ? "Torre da Constelação · " : "") +
      new Date(r.gravado).toLocaleDateString("pt-BR") +
      " · " +
      r.personagens +
      " personagens · " +
      tempo(r.duracao)
    );
  }
  async carregar(pagina = 0, id?: string) {
    window.clearTimeout(this.espera);
    const consulta = ++this.consulta;
    this.manual.set(null);
    this.erro.set("");
    this.lendo.set(true);
    try {
      if (id) {
        this.abrindo.set(true);
        const replay = await this.api.abrir(id);
        this.atual.set(replay);
        this.salvo.set({ id, meu: replay.meu, publico: replay.publico });
      } else {
        this.arquivoLocal = undefined;
        this.atual.set(null);
        const dados = await this.api.listar(pagina, this.meus(), {
          ...this.filtros(),
          favoritos: this.favoritos(),
          ordem: this.ordem(),
        });
        if (consulta !== this.consulta) return;
        this.lista.set(dados);
        this.pagina.set(pagina);
      }
    } catch (e) {
      if (consulta === this.consulta) this.erro.set(mensagemDeErro(e));
    } finally {
      this.abrindo.set(false);
      if (consulta === this.consulta) this.lendo.set(false);
    }
  }
  emLeitura() {
    return !!this.worker;
  }
  cancelar() {
    this.worker?.terminate();
    this.worker = undefined;
    window.clearTimeout(this.timer);
    this.lendo.set(false);
  }
  async importar(input: HTMLInputElement) {
    window.clearTimeout(this.espera);
    const arquivo = input.files?.[0];
    input.value = "";
    if (!arquivo) return;
    if (!/\.rrf$/i.test(arquivo.name) || arquivo.size > 32 * 1024 * 1024) {
      this.erro.set("Escolha um replay .rrf de até 32 MB.");
      return;
    }
    this.manual.set(null);
    this.erro.set("");
    this.lendo.set(true);
    try {
      const worker = (this.worker = new Worker(new URL("../data/leitor.worker", import.meta.url), {
        type: "module",
      }));
      const falha = () => {
        this.cancelar();
        this.erro.set("Não foi possível ler o replay. Confira a versão 0.05 e o limite de 80 mil eventos.");
      };
      worker.onerror = falha;
      worker.onmessage = ({ data }: { data: Replay | null }) => {
        if (!data) {
          falha();
          return;
        }
        this.cancelar();
        this.salvo.set(null);
        this.publicar.set(true);
        this.liberarOriginal.set(true);
        if (data.identidade) data.identidade.arquivo = arquivo.name;
        this.arquivoLocal = arquivo;
        this.atual.set(data);
      };
      this.timer = window.setTimeout(falha, 30000);
      const bytes = await arquivo.arrayBuffer();
      if (this.worker === worker) worker.postMessage(bytes, [bytes]);
    } catch {
      this.cancelar();
      this.erro.set("Falha na leitura. Selecione o arquivo novamente.");
    }
  }
  async salvar(r: Replay) {
    this.enviando.set(true);
    const ok = await this.acao.executar(async () => {
      const acesso = await this.api.salvar(r, this.publicar(), this.publicar() && this.liberarOriginal());
      this.salvo.set({ ...acesso, meu: true });
      this.atual.set({ ...r, ...acesso });
      if (acesso.original) this.arquivoLocal = undefined;
      else if (this.arquivoLocal) await this.enviarOriginal(acesso.id, this.arquivoLocal);
    }, "Replay salvo");
    this.enviando.set(false);
    this.erro.set(
      ok
        ? ""
        : this.salvo()
          ? "Análise salva, mas o envio do original falhou. Clique em Anexar original .rrf para tentar novamente."
          : "Não foi possível salvar. Tente novamente.",
    );
  }
  async alternar() {
    this.manual.set(null);
    const acesso = this.salvo();
    if (!acesso) {
      this.publicar.update((v) => !v);
      return;
    }
    if (!acesso.meu || this.enviando()) return;
    this.enviando.set(true);
    const ok = await this.acao.executar(
      async () => {
        const resultado = await this.api.visibilidade(acesso.id, !acesso.publico);
        this.salvo.set({ ...acesso, ...resultado });
        if (!resultado.publico) this.atual.update((r) => r && { ...r, downloadPublico: false });
      },
      acesso.publico ? "Replay privado" : "Replay público",
    );
    this.erro.set(ok ? "" : "Não foi possível alterar a visibilidade.");
    this.enviando.set(false);
  }
  async excluir(r: Resumo) {
    if (
      !(await this.confirmar.perguntar({
        titulo: "Excluir análise?",
        descricao:
          titulo(r) +
          " · " +
          this.descricao(r) +
          ". O anexo do servidor também será excluído, se houver. A cópia no computador será mantida.",
        confirmar: "Excluir",
        perigo: true,
      }))
    )
      return;
    this.enviando.set(true);
    const ok = await this.acao.executar(() => this.api.excluir(r.id), "Análise excluída");
    if (ok) await this.carregar(this.lista().length === 1 ? Math.max(0, this.pagina() - 1) : this.pagina());
    else this.erro.set("Não foi possível excluir. Tente novamente.");
    this.enviando.set(false);
  }
}
