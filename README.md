# DSW Wheel Hub

Interface grafica para configuracao e manutencao de volantes baseados no ecossistema BR Wheel / DSW Wheel.

<img width="1365" height="716" alt="image" src="https://github.com/user-attachments/assets/758743ac-4486-4df9-ba6d-0e398fcd2f06" />


## O que faz

- Detecta a base conectada e mostra firmware, placa, encoder, saida e botoes.
- Permite ajustar volante, FFB, pedais, cambio XY e monitor serial.
- Salva, aplica, importa e exporta perfis de configuracao.
- Inclui wizard de gravacao de firmware com busca por recursos obrigatorios e proibidos.
- Abre ligacoes eletricas e utilitarios auxiliares a partir da interface.

## Estrutura principal

- `interface grafica/app.py`: inicializacao da janela WebView.
- `interface grafica/backend.py`: backend Python, serial, firmware e estado da base.
- `interface grafica/ui/`: HTML, CSS e JavaScript da interface.

## Uso rapido

1. Abra o aplicativo.
2. Selecione a porta serial detectada.
3. Clique em `Conectar`.
4. Ajuste os parametros desejados ou grave um firmware pelo Lobby.

## Creditos

- Milos Rankovic
- Fernando Igor
- Etienne Saint-Paul

## Observacoes

- O projeto usa `pywebview` no frontend desktop.
- Algumas ferramentas externas e gravacao de firmware dependem dos arquivos locais incluidos no repositorio.
