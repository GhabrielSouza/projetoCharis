<?php

/*
|--------------------------------------------------------------------------
| Bot de atendimento do WhatsApp
|--------------------------------------------------------------------------
| Textos fixos do bot. Edite aqui para mudar o que o bot responde.
| As credenciais da Meta ficam em config/services.php (whatsapp).
*/

return [

    // Minutos sem resposta até a conversa voltar para o menu inicial.
    'expira_minutos' => 30,

    // Tentativas erradas (CPF, data) antes de voltar ao menu.
    'max_tentativas' => 3,

    'textos' => [
        'boas_vindas' => "Olá! Sou o assistente virtual do *Projeto Social Graça em Movimento*.\nResponda com o número da opção:",

        'menu' => "1 - Ver meu próximo agendamento\n2 - Informações sobre cesta básica\n3 - Horários e endereço\n4 - Deixar recado para a secretaria",

        'cesta_basica' => "*Cesta básica*\n[PREENCHER: quem tem direito, documentos necessários e dias de entrega.]",

        'horarios' => "*Horários e endereço*\n[PREENCHER: dias e horários de funcionamento e endereço completo.]",

        'rodape_menu' => 'Digite *0* a qualquer momento para voltar ao menu.',
    ],

];
