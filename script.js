// ================= SELEÇÃO DE ELEMENTOS DO DOM =================
const braco = document.getElementById('braco-lancador');
const bracoEsquerdo = document.getElementById('braco-esquerdo');
const tampa = document.getElementById('tampa');
const lixeira = document.getElementById('lixeira');
const corpoLixeira = document.getElementById('corpo-lixeira');
const conteudoLixeira = document.getElementById('conteudo-lixeira');
const caixaMira = document.getElementById('caixa-mira');
const arcoMira = document.getElementById('arco-mira');
const txtPontos = document.getElementById('pontos');

const boca = document.getElementById('boca');
const pensamento = document.getElementById('pensamento');
const olhosNormais = document.getElementById('olhos-normais');
const olhosDor = document.getElementById('olhos-dor');
const cabeca = document.getElementById('cabeca');
const boneco = document.getElementById('boneco');
const estrelas = document.getElementById('estrelas-tontura');
const letrasTitulo = document.querySelectorAll('.letra-titulo');
const pupilas = document.querySelectorAll('.pupila');
const telaGameOver = document.getElementById('tela-game-over');
const pontosFinais = document.getElementById('pontos-finais');

// ================= ESTADO GLOBAL DO JOGO =================
let mirando = false;
let mouseX = 0;
let mouseY = 0;
let score = 0;
let reacaoTimeout = null;
let estaTonto = false;
let jogoAtivo = true;

let bolinhasNoCesto = 0;
const LIMITE_LOTACAO = 15;
let vidas = 3;

// Lista de turnos para o cenário
const turnos = ['manha', 'tarde', 'noite'];
let indiceTurno = 0;

// ================= CONTROLE DE TURNOS (CENÁRIO) =================
function atualizarTurnoCenario() {
    document.body.classList.remove('turno-manha', 'turno-tarde', 'turno-noite');
    const turnoAtual = turnos[indiceTurno];
    document.body.classList.add(`turno-${turnoAtual}`);
    indiceTurno = (indiceTurno + 1) % turnos.length;
}

// Inicializa o primeiro turno
atualizarTurnoCenario();

// ================= MOTOR DE ÁUDIO SINTETIZADO =================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let sequenciadorMusica = null;

const notasMusica = [523.25, 587.33, 659.25, 698.46, 783.99, 659.25, 587.33, 523.25];
let indiceNota = 0;

function tocarNotaMusica() {
    if (!jogoAtivo) return;
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(notasMusica[indiceNota], audioCtx.currentTime);

        gain.gain.setValueAtTime(0.02, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.25);

        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);

        indiceNota = (indiceNota + 1) % notasMusica.length;
    } catch (e) { }
}

function iniciarSomDoJogo() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    document.getElementById('tela-inicial').style.display = 'none';

    if (!sequenciadorMusica) {
        sequenciadorMusica = setInterval(tocarNotaMusica, 350);
    }
}

function tocarSomCesto() {
    try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = document.getElementById('tela-inicial').style.display === 'flex' ? null : audioCtx.createGain();
        if(!gain) return;
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const agora = audioCtx.currentTime;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, agora);
        osc.frequency.setValueAtTime(659.25, agora + 0.08);
        gain.gain.setValueAtTime(0.15, agora);
        gain.gain.linearRampToTimeConstant(0, agora + 0.05, 0.1);
        osc.start(agora); osc.stop(agora + 0.3);
    } catch (e) { }
}

function tocarSomFundoBau() {
    try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const agora = audioCtx.currentTime;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, agora);
        osc.frequency.exponentialRampToValueAtTime(80, agora + 0.1);
        gain.gain.setValueAtTime(0.25, agora);
        gain.gain.linearRampToValueAtTime(0, agora + 0.12);
        osc.start(agora); osc.stop(agora + 0.15);
    } catch (e) { }
}

function tocarSomDano() {
    try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const agora = audioCtx.currentTime;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(250, agora);
        osc.frequency.linearRampToValueAtTime(100, agora + 0.25);
        gain.gain.setValueAtTime(0.2, agora);
        gain.gain.linearRampToValueAtTime(0, agora + 0.25);
        osc.start(agora); osc.stop(agora + 0.25);
    } catch (e) { }
}

function tocarSomImpactoChao() {
    try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const agora = audioCtx.currentTime;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, agora);
        osc.frequency.linearRampToValueAtTime(60, agora + 0.15);

        gain.gain.setValueAtTime(0.3, agora);
        gain.gain.linearRampToValueAtTime(0, agora + 0.15);

        osc.start(agora);
        osc.stop(agora + 0.16);
    } catch (e) { }
}

// ================= CONTROLE DE MOVIMENTO DO PERSONAGEM =================
let peppaX = 40;
let peppaY = 0;
let velYPeppa = 0;
let noChao = true;

const velocidadePeppa = 8;
const gravidadePeppa = 0.6;
const forcaPulo = 14;
const teclasPressionadas = {};

boneco.style.position = 'absolute';

function atualizarPosicaoPeppa() {
    if (estaTonto || !jogoAtivo) return;

    let movendo = false;

    if (teclasPressionadas['a'] || teclasPressionadas['arrowleft']) {
        peppaX -= velocidadePeppa;
        movendo = true;
    }
    if (teclasPressionadas['d'] || teclasPressionadas['arrowright']) {
        peppaX += velocidadePeppa;
        movendo = true;
    }

    if ((teclasPressionadas['w'] || teclasPressionadas[' '] || teclasPressionadas['arrowup']) && noChao) {
        velYPeppa = -forcaPulo;
        noChao = false;
    }

    if (!noChao) {
        velYPeppa += gravidadePeppa;
        peppaY -= velYPeppa;

        if (peppaY <= 0) {
            peppaY = 0;
            velYPeppa = 0;
            noChao = true;
            tocarSomImpactoChao();
        }
    }

    if (movendo && noChao) {
        boneco.classList.add('andando');
        bracoEsquerdo.classList.add('braco-esquerdo-andando');
        if (!mirando) {
            braco.classList.add('braco-direito-andando');
        } else {
            braco.classList.remove('braco-direito-andando');
        }
    } else {
        boneco.classList.remove('andando');
        bracoEsquerdo.classList.remove('braco-esquerdo-andando');
        braco.classList.remove('braco-direito-andando');
    }

    const limiteMaximo = window.innerWidth - 300;
    peppaX = Math.max(10, Math.min(peppaX, limiteMaximo));

    boneco.style.left = `${peppaX}px`;
    boneco.style.bottom = `${40 + peppaY}px`;
}

document.addEventListener('keydown', (e) => { teclasPressionadas[e.key.toLowerCase()] = true; });
document.addEventListener('keyup', (e) => { teclasPressionadas[e.key.toLowerCase()] = false; });

function loopMovimento() {
    atualizarPosicaoPeppa();
    requestAnimationFrame(loopMovimento);
}
loopMovimento();

function getPosicaoMao() {
    const rectBraco = braco.getBoundingClientRect();
    return { x: rectBraco.left + (rectBraco.width / 2), y: rectBraco.top + 10 };
}

// ================= SISTEMA DE MIRA =================
document.addEventListener('mousedown', (e) => {
    if (estaTonto || !jogoAtivo || (document.getElementById('tela-inicial') && document.getElementById('tela-inicial').style.display === 'flex')) return;
    mirando = true;
    braco.classList.remove('braco-direito-andando');
    caixaMira.style.display = 'block';
    atualizarMiraEMovimento(e);
});

document.addEventListener('mousemove', (e) => { atualizarMiraEMovimento(e); });

function atualizarMiraEMovimento(e) {
    if (!jogoAtivo) return;
    mouseX = e.clientX; mouseY = e.clientY;
    const rectCabeca = cabeca.getBoundingClientRect();
    const cabecaX = rectCabeca.left + rectCabeca.width / 2;
    const cabecaY = rectCabeca.top + rectCabeca.height / 2;
    const dxCabeca = mouseX - cabecaX; const dyCabeca = mouseY - cabecaY;
    const anguloCabeca = Math.atan2(dyCabeca, dxCabeca);

    if (mirando && !estaTonto) {
        let grausRotação = anguloCabeca * (180 / Math.PI);
        if (grausRotação > 90) grausRotação = (grausRotação - 180) * 0.2;
        else if (grausRotação < -90) grausRotação = (grausRotação + 180) * 0.2;
        else grausRotação = grausRotação * 0.2;

        cabeca.style.transform = `rotate(${Math.max(-15, Math.min(15, grausRotação))}deg)`;
        const pupilaX = Math.cos(anguloCabeca) * 4; const pupilaY = Math.sin(anguloCabeca) * 4;
        pupilas.forEach(p => p.style.transform = `translate(${pupilaX}px, ${pupilaY}px)`);

        const mao = getPosicaoMao();
        const midX = (mao.x + mouseX) / 2;
        const midY = Math.min(mao.y, mouseY) - Math.abs(mouseX - mao.x) * 0.4;
        arcoMira.setAttribute('d', `M ${mao.x} ${mao.y} Q ${midX} ${midY} ${mouseX} ${mouseY}`);
        braco.style.transform = `rotate(${(Math.atan2(midY - mao.y, midX - mao.x) * (180 / Math.PI)) - 110}deg)`;
    } else if (!mirando && !estaTonto) {
        pupilas.forEach(p => p.style.transform = `translate(${Math.cos(anguloCabeca) * 2}px, ${Math.sin(anguloCabeca) * 2}px)`);
    }
}

// ================= SISTEMA DE DANOS E REAÇÕES =================
function reagirADor() {
    if (estaTonto || !jogoAtivo) return;
    estaTonto = true;
    clearTimeout(reacaoTimeout);

    if (vidas > 0) {
        const coracao = document.getElementById(`v${vidas}`);
        if(coracao) coracao.classList.add('coracao-quebrado');
        vidas--;
        tocarSomDano();
    }

    olhosNormais.style.display = 'none'; olhosDor.style.display = 'flex';
    boca.className = 'boca-peppa dor-boca'; cabeca.classList.add('cabeca-vermelha');
    pensamento.textContent = vidas > 0 ? 'Oinc! Cuidado! 😵‍💫🐷' : 'Não aguento mais! Oinc... 💀';
    pensamento.classList.add('visivel');
    bracoEsquerdo.classList.add('dor-braco'); boneco.classList.add('tonto'); estrelas.style.display = 'flex';
    pupilas.forEach(p => p.style.transform = 'translate(0px, 0px)');

    if (vidas <= 0) {
        setTimeout(() => { executarGameOver(); }, 1000);
        return;
    }

    reacaoTimeout = setTimeout(() => {
        olhosNormais.style.display = 'flex'; olhosDor.style.display = 'none'; boca.className = 'boca-peppa neutra';
        cabeca.classList.remove('cabeca-vermelha'); cabeca.style.transform = 'rotate(0deg)';
        pensamento.classList.remove('visivel'); bracoEsquerdo.classList.remove('dor-braco');
        boneco.classList.remove('tonto'); estrelas.style.display = 'none'; estaTonto = false;
    }, 2000);
}

function executarGameOver() {
    jogoAtivo = false;
    pontosFinais.textContent = score;
    telaGameOver.style.display = 'flex';
}

function reiniciarJogo() {
    score = 0; vidas = 3; bolinhasNoCesto = 0; estaTonto = false; jogoAtivo = true;
    txtPontos.textContent = "0";
    conteudoLixeira.innerHTML = '';
    corpoLixeira.className = 'corpo-lixeira'; 
    telaGameOver.style.display = 'none';
    pensamento.classList.remove('visivel');
    estrelas.style.display = 'none';
    boneco.className = 'peppa';
    cabeca.className = 'cabeca-peppa';
    cabeca.style.transform = 'rotate(0deg)';
    olhosNormais.style.display = 'flex'; olhosDor.style.display = 'none'; boca.className = 'boca-peppa neutra';
    bracoEsquerdo.className = 'braco-peppa esquerdo';
    bracoEsquerdo.classList.remove('braco-esquerdo-andando');
    braco.classList.remove('braco-direito-andando');
    
    // CORREÇÃO: Limpa todas as bolinhas espalhadas que quicaram no chão
    document.querySelectorAll('.bolinha').forEach(bola => bola.remove());

    for (let i = 1; i <= 3; i++) { 
        const coracao = document.getElementById(`v${i}`);
        if(coracao) coracao.classList.remove('coracao-quebrado'); 
    }
}

// ================= GESTÃO DE ACERTOS VISUAIS NO CESTO =================
function adicionarBolaNoCesto() {
    bolinhasNoCesto++;
    
    if (bolinhasNoCesto > LIMITE_LOTACAO) {
        corpoLixeira.classList.add('cesto-verde-limpeza');
        setTimeout(() => { 
            conteudoLixeira.innerHTML = ''; 
            bolinhasNoCesto = 0; 
            corpoLixeira.classList.remove('cesto-verde-limpeza'); 
        }, 600);
        return;
    }

    const bolaInterna = document.createElement('div');
    bolaInterna.classList.add('bolinha-interna');
    const camadas = Math.floor((bolinhasNoCesto - 1) / 5);
    const posicaoNaCamada = (bolinhasNoCesto - 1) % 5;
    bolaInterna.style.top = '-20px';
    bolaInterna.style.left = `${12 + (posicaoNaCamada * 20) + (Math.random() * 4 - 2)}px`;
    conteudoLixeira.appendChild(bolaInterna);

    setTimeout(() => {
        bolaInterna.style.top = `${155 - (10 + (camadas * 24)) - 18}px`;
        if (jogoAtivo) tocarSomFundoBau();
    }, 50);
}

// ================= MECÂNICA DE LANÇAMENTO E FÍSICA ATUALIZADA (QUIQUE NO CHÃO) =================
document.addEventListener('mouseup', () => {
    if (!mirando || !jogoAtivo) return;
    mirando = false; 
    caixaMira.style.display = 'none';

    const mao = getPosicaoMao();
    const bolinha = document.createElement('div');
    bolinha.classList.add('bolinha');
    document.body.appendChild(bolinha);

    let velX = (mouseX - mao.x) * 0.05;
    let velY = (Math.min(mao.y, mouseY) - mao.y) * 0.05 - Math.abs(mouseX - mao.x) * 0.02;
    let bolaX = mao.x; 
    let bolaY = mao.y;
    let frameId = null;
    let tempoDeVoo = 0;
    let jaEntrou = false;

    if (!estaTonto) cabeca.style.transform = 'rotate(0deg)';

    function simularFisicaBorracha() {
        if (jaEntrou || !jogoAtivo) { bolinha.remove(); return; }
        tempoDeVoo++; 
        velY += 0.25; // Gravidade atuando na bolinha
        bolaX += velX; 
        bolaY += velY;

        // Limite das paredes laterais da janela (quica nos cantos da tela)
        if (bolaX < 10) { bolaX = 10; velX = Math.abs(velX) * 0.6; }
        if (bolaX > window.innerWidth - 10) { bolaX = window.innerWidth - 10; velX = -Math.abs(velX) * 0.6; }

        // AJUSTE CRÍTICO: Física de Quique no Chão baseado na altura da Peppa (bottom: 40px)
        const alturaChao = window.innerHeight - 40 - 10; // 10 é o raio da bolinha
        if (bolaY >= alturaChao) {
            bolaY = alturaChao;
            
            // Se ainda tiver energia vertical, quica invertendo a direção
            if (Math.abs(velY) > 1.5) {
                velY = -Math.abs(velY) * 0.5; // Perde 50% da força no impacto
                velX *= 0.7;                  // Atrito reduz velocidade horizontal
                tocarSomImpactoChao();
            } else {
                // Parou completamente de quicar, fixa no chão de forma estática
                velY = 0;
                velX = 0;
                bolinha.style.left = `${bolaX - 10}px`; 
                bolinha.style.top = `${bolaY - 10}px`;
                cancelAnimationFrame(frameId);
                return; 
            }
        }

        // Interação com as letras do título
        letrasTitulo.forEach((letra) => {
            const rect = letra.getBoundingClientRect();
            if (bolaX >= rect.left && bolaX <= rect.right && bolaY >= rect.top && bolaY <= rect.bottom) {
                letra.classList.add('impacto-titulo');
                setTimeout(() => letra.classList.remove('impacto-titulo'), 400);
                velY = Math.abs(velY) * 0.8 + 2; 
                bolaY = rect.bottom + 5;
            }
        });

        // Detecção e colisão na lixeira
        const rectLax = lixeira.getBoundingClientRect();
        const cestoEsquerda = rectLax.left; 
        const cestoDireita = rectLax.right;
        const cestoTopo = rectLax.top; 
        const cestoFundo = rectLax.bottom;

        if (bolaX >= cestoEsquerda && bolaX <= cestoDireita) {
            if (bolaY >= cestoTopo - 25 && bolaY <= cestoTopo + 25) {
                jaEntrou = true; 
                cancelAnimationFrame(frameId); 
                tampa.classList.add('abrir-tampa');
                
                score++; 
                txtPontos.textContent = score;
                
                tocarSomCesto(); 
                adicionarBolaNoCesto(); 
                bolinha.remove(); 
                
                setTimeout(() => { tampa.classList.remove('abrir-tampa'); }, 500);

                if (score >= 30) {
                    setTimeout(() => {
                        reiniciarJogo();
                        atualizarTurnoCenario();
                    }, 600);
                }
                return;
            }
            if (!jaEntrou && bolaY > cestoTopo + 25 && bolaY < cestoFundo) {
                const cestoCentroX = cestoEsquerda + (rectLax.width / 2);
                if (bolaX < cestoCentroX) { bolaX = cestoEsquerda - 12; velX = -Math.abs(velX) * 0.7; }
                else { bolaX = cestoDireita + 12; velX = Math.abs(velX) * 0.7; }
            }
        }

        // Sistema de auto-dano (Acertar a própria cabeça)
        const rectCabeca = cabeca.getBoundingClientRect();
        const distDX = bolaX - (rectCabeca.left + rectCabeca.width / 2);
        const distDY = bolaY - (rectCabeca.top + rectCabeca.height / 2);
        if (tempoDeVoo > 12 && Math.sqrt(distDX * distDX + distDY * distDY) <= 52) {
            cancelAnimationFrame(frameId); 
            bolinha.remove();
            reagirADor(); 
            return;
        }

        if (!jaEntrou && jogoAtivo) {
            bolinha.style.left = `${bolaX - 10}px`; 
            bolinha.style.top = `${bolaY - 10}px`;
            frameId = requestAnimationFrame(simularFisicaBorracha);
        }
    }
    frameId = requestAnimationFrame(simularFisicaBorracha);
    braco.style.transform = 'rotate(0deg)';
});

document.addEventListener('mouseup', () => {
    if (!mirando || !jogoAtivo) return;
    mirando = false; 
    caixaMira.style.display = 'none';

    const mao = getPosicaoMao();
    const bolinha = document.createElement('div');
    bolinha.classList.add('bolinha'); // Este elemento agora gera o Ursinho Rosa via CSS
    document.body.appendChild(bolinha);

    let velX = (mouseX - mao.x) * 0.05;
    let velY = (Math.min(mao.y, mouseY) - mao.y) * 0.05 - Math.abs(mouseX - mao.x) * 0.02;
    let bolaX = mao.x; 
    let bolaY = mao.y;
    let frameId = null;
    let tempoDeVoo = 0;
    let jaEntrou = false;

    if (!estaTonto) cabeca.style.transform = 'rotate(0deg)';

    function simularFisicaBorracha() {
        if (jaEntrou || !jogoAtivo) { bolinha.remove(); return; }
        tempoDeVoo++; 
        velY += 0.25; 
        bolaX += velX; 
        bolaY += velY;

        // Quica nos cantos da tela (paredes laterais)
        if (bolaX < 12) { bolaX = 12; velX = Math.abs(velX) * 0.6; }
        if (bolaX > window.innerWidth - 12) { bolaX = window.innerWidth - 12; velX = -Math.abs(velX) * 0.6; }

        // EXCLUSIVO: O ursinho só quica de verdade ao tocar a linha do chão
        const alturaChao = window.innerHeight - 40 - 12; 
        if (bolaY >= alturaChao) {
            bolaY = alturaChao;
            if (Math.abs(velY) > 1.5) {
                velY = -Math.abs(velY) * 0.5; 
                velX *= 0.7;                  
                tocarSomImpactoChao();
            } else {
                velY = 0; velX = 0;
                bolinha.style.left = `${bolaX - 12}px`; 
                bolinha.style.top = `${bolaY - 12}px`;
                cancelAnimationFrame(frameId);
                return; 
            }
        }

        // Interação cosmética com as letras do título
        letrasTitulo.forEach((letra) => {
            const rect = letra.getBoundingClientRect();
            if (bolaX >= rect.left && bolaX <= rect.right && bolaY >= rect.top && bolaY <= rect.bottom) {
                letra.classList.add('impacto-titulo');
                setTimeout(() => letra.classList.remove('impacto-titulo'), 400);
                velY = Math.abs(velY) * 0.8 + 2; 
                bolaY = rect.bottom + 5;
            }
        });

        // Verificação da Lixeira (Apenas a captura na boca, sem colisão externa no ar)
        const rectLax = lixeira.getBoundingClientRect();
        const cestoEsquerda = rectLax.left; 
        const cestoDireita = rectLax.right;
        const cestoTopo = rectLax.top; 

        if (bolaX >= cestoEsquerda && bolaX <= cestoDireita) {
            // Entrou perfeitamente no topo do cesto (Acerto)
            if (bolaY >= cestoTopo - 25 && bolaY <= cestoTopo + 25) {
                jaEntrou = true; 
                cancelAnimationFrame(frameId); 
                tampa.classList.add('abrir-tampa');
                
                score++; 
                txtPontos.textContent = score;
                
                tocarSomCesto(); 
                adicionarBolaNoCesto(); 
                bolinha.remove(); 
                
                setTimeout(() => { tampa.classList.remove('abrir-tampa'); }, 500);

                if (score >= 30) {
                    setTimeout(() => {
                        reiniciarJogo();
                        atualizarTurnoCenario();
                    }, 600);
                }
                return;
            }
        }

        // Sistema de auto-dano na cabeça da Peppa
        const rectCabeca = cabeca.getBoundingClientRect();
        const distDX = bolaX - (rectCabeca.left + rectCabeca.width / 2);
        const distDY = bolaY - (rectCabeca.top + rectCabeca.height / 2);
        if (tempoDeVoo > 12 && Math.sqrt(distDX * distDX + distDY * distDY) <= 52) {
            cancelAnimationFrame(frameId); 
            bolinha.remove();
            reagirADor(); 
            return;
        }

        if (!jaEntrou && jogoAtivo) {
            bolinha.style.left = `${bolaX - 12}px`; 
            bolinha.style.top = `${bolaY - 12}px`;
            frameId = requestAnimationFrame(simularFisicaBorracha);
        }
    }
    frameId = requestAnimationFrame(simularFisicaBorracha);
    braco.style.transform = 'rotate(0deg)';
});
