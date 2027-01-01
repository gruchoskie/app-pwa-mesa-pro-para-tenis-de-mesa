// Botões de compartilhar e baixar uma imagem. Ela é gerada antes do toque,
// porque o celular só abre o menu de compartilhar em resposta imediata.
import { h, avisar } from './ui.js';
import { baixar } from './backup.js';

export function botoesDeImagem(promessa) {
  let arquivo;
  const enviar = h('button', { type: 'button', class: 'botao', disabled: true }, 'Preparando imagem…');
  const salvar = h('button', { type: 'button', class: 'botao secundario', disabled: true, onclick: () => baixar(arquivo) }, 'Baixar imagem');
  promessa.then((f) => {
    arquivo = f;
    salvar.disabled = false;
    if (!navigator.canShare?.({ files: [f] })) { enviar.hidden = true; return; }
    enviar.disabled = false;
    enviar.textContent = 'Compartilhar imagem';
    enviar.addEventListener('click', () => navigator.share({ files: [arquivo] }).catch((e) => {
      if (e.name !== 'AbortError') avisar('Não foi possível compartilhar. Use "Baixar imagem".');
    }));
  }).catch((e) => {
    console.error(e);
    enviar.textContent = 'Imagem indisponível';
  });
  return [enviar, salvar];
}
