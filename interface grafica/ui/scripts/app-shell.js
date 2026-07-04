(function () {
  var app = {
    state: {
      snapshot: null,
      currentTab: "connection",
      pollHandle: null,
      apiWaitHandle: null,
      pollRequestHandle: null,
      pollInFlight: false,
      booted: false,
      apiReady: false,
      profileSelection: "",
      firmwareUiStep: 1,
      firmwareMatches: [],
      firmwareSearch: null,
      firmwareFilterState: {},
      windowSettings: {
        theme: "default",
        fontScale: "default"
      },
      eepromSaveTimer: null,
      eepromSaveDeadline: 0,
      eepromSaveTick: null,
      staticData: {
        firmware_catalog: [],
        firmware_feature_options: [],
        output_frequency_options: []
      },
      helpTopics: {}
    },
    tabs: {}
  };

  var defaultHelpTopics = {
    "about-overview": {
      title: "About",
      what: "Resume o software, sua versao instalada e os links principais do projeto DSW Wheel.",
      when: "Use quando quiser localizar o repositorio, documentacao e referencias do projeto.",
      care: "Os links externos abrem fora do app.",
      example: "Abra o repositorio para consultar arquivos, atualizacoes e material de configuracao do volante."
    },
    "about-links": {
      title: "Links uteis",
      what: "Agrupa os atalhos principais do projeto, como repositorio, issues e comunidade.",
      when: "Use quando precisar baixar atualizacoes, relatar problemas ou buscar apoio.",
      care: "Os links externos abrem fora do app.",
      example: "Abra Issues para relatar um bug ou o Discord para pedir ajuda rapida."
    },
    "about-firmware": {
      title: "Projeto conectado",
      what: "Mostra o firmware detectado, a placa, as flags e os recursos principais da base conectada.",
      when: "Use para conferir compatibilidade antes de mexer em FFB, pedais ou gravacao.",
      care: "Os dados dependem da leitura atual da placa.",
      example: "Se a flag de XY nao aparecer, a aba de cambio pode ficar indisponivel."
    },
    "about-credits": {
      title: "Creditos",
      what: "Lista os autores essenciais e a origem do trabalho de firmware usado pelo projeto.",
      when: "Use para referencia historica ou para chegar aos repositorios dos autores.",
      care: "Nem todos os autores historicos possuem link publico confirmado aqui.",
      example: "Abra o GitHub do autor principal para acompanhar a linha do firmware."
    },
    "wheel-basics": {
      title: "Basico do volante",
      what: "Reune rotacao maxima, encoder CPR/PPR, ganho geral de FFB e a resolucao de saida lida da firmware.",
      when: "Use ao configurar a base logo apos conectar ou trocar de firmware.",
      care: "CPR e PPR precisam ser coerentes com o encoder fisico para evitar escala errada.",
      example: "Se seu encoder for 600 PPR, o valor final costuma ficar em 2400 CPR."
    },
    "wheel-actions": {
      title: "Acoes do volante",
      what: "Executa comandos de servico como recentralizar, recalibrar e resetar Z-index quando a firmware suportar.",
      when: "Use apos trocar encoder, recenter ou quando o eixo perder referencia.",
      care: "Alguns botoes so aparecem em firmwares que realmente suportam a acao.",
      example: "Use Recentralizar volante quando o centro fisico e o centro logico estiverem desalinhados."
    },
    "wheel-monitor": {
      title: "Monitor do joystick",
      what: "Mostra o dispositivo detectado no Windows, os eixos ativos e os botoes pressionados em tempo real.",
      when: "Use para diagnostico rapido depois de conectar a placa ou aplicar um perfil.",
      care: "A leitura depende de o Windows reconhecer corretamente o joystick pelo VID/PID.",
      example: "Gire o volante e pressione botoes para validar se tudo esta chegando ao sistema."
    },
    "firmware-tools": {
      title: "Ferramentas do Lobby",
      what: "Agrupa gravacao de firmware, utilitarios externos e o navegador de ligacoes eletricas.",
      when: "Use antes de configurar a base ou quando precisar testar, atualizar ou consultar diagramas.",
      care: "Ferramentas externas abrem fora do app e podem exigir permissao do Windows.",
      example: "Abra Ligacoes Eletricas para conferir um pinout antes de soldar sensores ou botoes."
    },
    "firmware-wizard": {
      title: "Wizard de firmware",
      what: "Guia a captura das portas USB, a deteccao do bootloader e a escolha do firmware mais compativel com filtros obrigatorios e proibidos.",
      when: "Use ao gravar firmware em Pro Micro, Leonardo ou Micro com bootloader AVR109.",
      care: "Escolha a placa correta e nao desconecte a USB durante a gravacao.",
      example: "Capture as portas atuais, marque o que o firmware deve ou nao deve ter, entre em bootloader e deixe o app detectar a nova porta automaticamente."
    },
    "profiles-manager": {
      title: "Gerenciador de perfis",
      what: "Permite criar, sobrescrever, renomear, apagar e aplicar perfis de configuracao da base.",
      when: "Use para salvar presets de volante, FFB, pedais e cambio.",
      care: "Aplicar um perfil envia configuracoes diretamente para a base conectada.",
      example: "Crie um perfil para drift e outro para formula sem precisar refazer todos os ajustes."
    },
    "shifter-grid": {
      title: "Matriz visual do cambio",
      what: "Exibe as zonas do eixo X/Y, a marcha atual, o neutro real e a posicao ao vivo do seletor.",
      when: "Use ao calibrar um cambio H analogico XY.",
      care: "O N central representa neutro real, entao ele deve aparecer quando nenhuma marcha estiver encaixada.",
      example: "Se a bolinha ficar entre zonas, ajuste as divisorias ate a marcha correta aparecer."
    },
    "shifter-settings": {
      title: "Faixas e comportamento",
      what: "Controla os cortes X/Y e opcoes como reverse invertido, modo 8 marchas e inversao de eixos.",
      when: "Use quando o mapeamento fisico do cambio nao bate com a marcha reconhecida.",
      care: "Confirme qual porta e qual logica de reverse sua montagem usa antes de inverter sinais.",
      example: "Ative modo 8 marchas apenas se o hardware realmente tiver essa posicao adicional."
    },
    "ffb-output": {
      title: "Saida e mapeamento FFB",
      what: "Agrupa o modo de saida, frequencia PWM/RCM, correcao de fase, monitor serial e eixo do xFFB quando suportado.",
      when: "Use ao casar a firmware com seu driver, ponte H ou saida analogica.",
      care: "Mude a frequencia e a correcao de fase apenas se souber como seu hardware responde.",
      example: "Se sua ponte H trabalha melhor com outra frequencia PWM, ajuste aqui e teste a resposta."
    }
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function hasApi() {
    return !!(window.pywebview && window.pywebview.api);
  }

  function text(value, fallback) {
    if (value === null || value === undefined || value === "") {
      return fallback || "-";
    }
    return String(value);
  }

  function setText(id, value, fallback) {
    var element = byId(id);
    if (!element) {
      return;
    }
    element.textContent = text(value, fallback);
  }

  function clearChildren(element) {
    while (element && element.firstChild) {
      element.removeChild(element.firstChild);
    }
  }

  function addClass(element, className) {
    if (element && element.classList) {
      element.classList.add(className);
    }
  }

  function removeClass(element, className) {
    if (element && element.classList) {
      element.classList.remove(className);
    }
  }

  function toggleHidden(element, hidden) {
    if (!element) {
      return;
    }
    if (hidden) {
      addClass(element, "is-hidden");
    } else {
      removeClass(element, "is-hidden");
    }
  }

  function idleSet(id, value) {
    var element = byId(id);
    if (!element || document.activeElement === element) {
      return;
    }
    element.value = value === null || value === undefined ? "" : value;
  }

  function idleCheck(id, value) {
    var element = byId(id);
    if (!element || document.activeElement === element) {
      return;
    }
    element.checked = !!value;
  }

  function percent(value) {
    var number = Number(value || 0);
    if (number < 0) {
      number = 0;
    }
    if (number > 100) {
      number = 100;
    }
    return number.toFixed(2).replace(".00", "") + "%";
  }

  function hex4(value) {
    var raw = Number(value || 0).toString(16).toUpperCase();
    while (raw.length < 4) {
      raw = "0" + raw;
    }
    return raw;
  }

  function boolText(value) {
    return value ? "Sim" : "Nao";
  }

  function appendOption(select, value, label, selected) {
    var option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = !!selected;
    select.appendChild(option);
  }

  function getModal(id) {
    if (!window.bootstrap) {
      return null;
    }
    return window.bootstrap.Modal.getOrCreateInstance(byId(id));
  }

  function openHelp(key) {
    var topic = app.state.helpTopics[key] || defaultHelpTopics[key];
    if (!topic) {
      return;
    }
    setText("uiHelpTitle", topic.title, "");
    setText("uiHelpWhat", topic.what, "");
    setText("uiHelpWhen", topic.when, "");
    setText("uiHelpCare", topic.care, "");
    setText("uiHelpExample", topic.example || "-", "");
    getModal("uiHelpModal").show();
  }

  function loadWindowSettings() {
    var theme = "";
    var fontScale = "";
    try {
      theme = window.localStorage.getItem("brwheel.theme") || "default";
      fontScale = window.localStorage.getItem("brwheel.fontScale") || "default";
    } catch (error) {
      theme = "default";
      fontScale = "default";
    }
    app.state.windowSettings.theme = theme;
    app.state.windowSettings.fontScale = fontScale;
    applyWindowSettings();
  }

  function persistWindowSettings() {
    try {
      window.localStorage.setItem("brwheel.theme", app.state.windowSettings.theme);
      window.localStorage.setItem("brwheel.fontScale", app.state.windowSettings.fontScale);
    } catch (error) {
      return;
    }
  }

  function applyWindowSettings() {
    var body = document.body;
    if (!body) {
      return;
    }
    body.setAttribute("data-theme", app.state.windowSettings.theme || "default");
    body.setAttribute("data-font-scale", app.state.windowSettings.fontScale || "default");
    idleSet("windowThemeSelect", app.state.windowSettings.theme || "default");
    idleSet("windowFontScaleSelect", app.state.windowSettings.fontScale || "default");
  }

  function setButtonState(id, enabled) {
    var button = byId(id);
    if (button) {
      button.disabled = !enabled;
    }
  }

  function renderPortSelect(id, ports, activePort) {
    var select = byId(id);
    var currentValue = select ? select.value : "";
    var selectedValue = activePort || currentValue;
    var likelyPort = "";
    var hasSelectedValue = false;
    var index;
    if (!select) {
      return;
    }

    clearChildren(select);
    if (!ports.length) {
      appendOption(select, "", "Nenhuma porta encontrada", true);
      return;
    }

    for (index = 0; index < ports.length; index += 1) {
      if (!likelyPort && ports[index].likely) {
        likelyPort = ports[index].device;
      }
      if (ports[index].device === selectedValue) {
        hasSelectedValue = true;
      }
      appendOption(
        select,
        ports[index].device,
        (ports[index].likely ? "* " : "") + ports[index].device + " - " + text(ports[index].description || ports[index].product, "porta serial"),
        ports[index].device === selectedValue
      );
    }

    if (!select.value && ports.length) {
      select.value = (hasSelectedValue ? selectedValue : "") || likelyPort || ports[0].device;
    }
  }

  function renderPortSelects(snapshot) {
    renderPortSelect("dockPortSelect", snapshot.ports, snapshot.connection.port);
  }

  function renderProfiles(snapshot) {
    var select = byId("dockProfileSelect");
    var current = app.state.profileSelection || (select ? select.value : "");
    var exists = false;
    var index;
    if (!select) {
      return;
    }

    clearChildren(select);
    appendOption(select, "", "Perfis salvos", !current);
    for (index = 0; index < snapshot.profiles.length; index += 1) {
      appendOption(
        select,
        snapshot.profiles[index].file,
        snapshot.profiles[index].name + (snapshot.profiles[index].firmware ? " - " + snapshot.profiles[index].firmware : ""),
        snapshot.profiles[index].file === current
      );
      if (snapshot.profiles[index].file === current) {
        exists = true;
      }
    }

    if (!exists) {
      current = "";
      select.value = "";
    }
    app.state.profileSelection = current;
  }

  function renderPortsPreview(ports) {
    var wrap = byId("firmwarePortsPreview");
    var index;
    if (!wrap) {
      return;
    }

    clearChildren(wrap);
    if (!ports || !ports.length) {
      wrap.textContent = "Nenhuma porta listada.";
      return;
    }

    for (index = 0; index < ports.length; index += 1) {
      var item = document.createElement("div");
      var strong = document.createElement("strong");
      var small = document.createElement("small");
      item.className = "port-preview-item" + (ports[index].likely ? " likely" : "");
      strong.textContent = ports[index].device;
      small.textContent = text(ports[index].description || ports[index].product, "porta serial");
      item.appendChild(strong);
      item.appendChild(small);
      wrap.appendChild(item);
    }
  }

  function hasSelectedProfile() {
    return !!app.state.profileSelection;
  }

  function selectedProfileFile() {
    return app.state.profileSelection || "";
  }

  function feedback(message, kind) {
    var serialPanel = byId("serialFeedback");
    var connectionHint = byId("connectionHint");
    var statusBadge = byId("dockStatus");

    if (serialPanel) {
      serialPanel.className = "note-panel";
      if (kind === "success") {
        addClass(serialPanel, "success");
      }
      if (kind === "error") {
        addClass(serialPanel, "error");
      }
      serialPanel.textContent = message || "";
    }

    if (connectionHint && app.state.currentTab === "connection" && message) {
      connectionHint.textContent = message;
    }

    if (statusBadge && message) {
      statusBadge.title = message;
    }
  }

  function callApi(method, args) {
    args = args || [];
    if (!hasApi()) {
      feedback("Backend serial ainda nao ficou pronto no WebView.", "error");
      return {
        then: function (resolve) {
          resolve({ ok: false, message: "api-unavailable" });
        }
      };
    }
    try {
      return window.pywebview.api[method].apply(window.pywebview.api, args).then(
        function (result) {
          if (result && result.data) {
            app.render(result.data);
          }
          if (method === "run_action" && args && args[0] === "save_eeprom" && result && result.ok) {
            clearEepromAutosave();
          } else if (shouldScheduleEepromSave(method, result)) {
            scheduleEepromAutosave();
          }
          if (result && result.message) {
            feedback(result.message, result.ok ? "success" : "error");
          }
          return result;
        },
        function (error) {
          feedback(String(error), "error");
          return { ok: false, message: String(error) };
        }
      );
    } catch (error) {
      feedback(String(error), "error");
      return {
        then: function (resolve) {
          resolve({ ok: false, message: String(error) });
        }
      };
    }
  }

  function buildCurrentProfileJson(snapshot, name) {
    return JSON.stringify(
      {
        schema_version: 1,
        name: name || "",
        created_at: "",
        firmware_version: snapshot.firmware.version,
        firmware_flags: snapshot.firmware.flags,
        settings: snapshot.settings,
        shifter: snapshot.shifter,
        manual_calibration: snapshot.manual_calibration
      },
      null,
      2
    );
  }

  function flagTitle(flag) {
    var options = app.state.staticData.firmware_feature_options || [];
    var index;
    for (index = 0; index < options.length; index += 1) {
      if (options[index].flag === flag) {
        return options[index].title;
      }
    }
    return String(flag || "").toUpperCase();
  }

  function joinFlagTitles(flags) {
    var labels = [];
    var index;
    for (index = 0; index < (flags || []).length; index += 1) {
      labels.push(flagTitle(flags[index]));
    }
    return labels.join(", ");
  }

  function renderSummary(snapshot) {
    var dockStatus = byId("dockStatus");
    setText("dockTx", percent(snapshot.serial_stats.tx_usage_percent), "");
    setText("dockRx", percent(snapshot.serial_stats.rx_usage_percent), "");
    setText("dockCmd", text(snapshot.serial_stats.commands_total, "0"), "0");
    setText("dockStatus", snapshot.connected ? "Online" : "Offline", "");

    if (dockStatus) {
      dockStatus.className = "badge";
      addClass(dockStatus, snapshot.connected ? "text-bg-success" : "text-bg-secondary");
    }

    if (!snapshot.connected || !(snapshot.capabilities && snapshot.capabilities.supports_save)) {
      clearEepromAutosave();
    }
    updateEepromSaveButton(snapshot);
  }

  function activateTab(tabName) {
    var buttons = document.querySelectorAll(".nav-tab");
    var pages = document.querySelectorAll(".tab-page");
    var index;

    for (index = 0; index < buttons.length; index += 1) {
      removeClass(buttons[index], "active");
      if (buttons[index].getAttribute("data-tab") === tabName) {
        addClass(buttons[index], "active");
      }
    }

    for (index = 0; index < pages.length; index += 1) {
      removeClass(pages[index], "active");
      if (pages[index].id === "tab-" + tabName) {
        addClass(pages[index], "active");
      }
    }

    app.state.currentTab = tabName;
  }

  function bindTabs() {
    var buttons = document.querySelectorAll(".nav-tab");
    var index;
    for (index = 0; index < buttons.length; index += 1) {
      buttons[index].onclick = function () {
        if (!this.disabled) {
          activateTab(this.getAttribute("data-tab"));
        }
      };
    }
  }

  function bindHelpTriggers() {
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest(".help-trigger");
      if (!trigger) {
        return;
      }
      event.preventDefault();
      openHelp(trigger.getAttribute("data-help-key"));
    });
  }

  function lockTabs(snapshot) {
    var buttons = document.querySelectorAll(".nav-tab");
    var index;
    for (index = 0; index < buttons.length; index += 1) {
      var tabName = buttons[index].getAttribute("data-tab");
      var enabled = tabName === "connection" || tabName === "about";
      if (snapshot.connected) {
        enabled = true;
      }
      if (tabName === "shifter") {
        enabled = snapshot.connected && snapshot.shifter.available;
      }
      buttons[index].disabled = !enabled;
      if (enabled) {
        removeClass(buttons[index], "is-locked");
      } else {
        addClass(buttons[index], "is-locked");
      }
    }

    toggleHidden(document.querySelector('.nav-tab[data-tab="shifter"]'), !snapshot.shifter.available);

    if (!snapshot.connected && app.state.currentTab !== "connection" && app.state.currentTab !== "about") {
      activateTab("connection");
    }
    if (!snapshot.shifter.available && app.state.currentTab === "shifter") {
      activateTab("about");
    }
  }

  function renderFooterLocks(snapshot) {
    var hasProfiles = snapshot.profiles && snapshot.profiles.length;
    setButtonState("dockConnectToggle", !!byId("dockPortSelect").value || snapshot.connected);
    setButtonState("dockSaveEeprom", snapshot.connected && snapshot.capabilities && snapshot.capabilities.supports_save);
    setButtonState("dockProfileEdit", !!hasProfiles || snapshot.connected);
    byId("dockConnectToggle").textContent = snapshot.connected ? "Desconectar" : "Conectar";
  }

  function renderFirmwareFeatureFilters() {
    var wrap = byId("firmwareFeatureFilters");
    var options = app.state.staticData.firmware_feature_options || [];
    var existing = document.querySelectorAll(".firmware-filter-chip");
    var index;
    if (!wrap) {
      return;
    }

    for (index = 0; index < existing.length; index += 1) {
      app.state.firmwareFilterState[existing[index].getAttribute("data-flag")] = existing[index].getAttribute("data-mode") || "ignore";
    }

    clearChildren(wrap);
    for (index = 0; index < options.length; index += 1) {
      var item = document.createElement("button");
      var state = normalizeFirmwareFilterMode(app.state.firmwareFilterState[options[index].flag]);
      var badge = document.createElement("strong");
      var span = document.createElement("span");
      item.type = "button";
      item.className = "filter-chip firmware-filter-chip";
      item.setAttribute("data-flag", options[index].flag);
      item.setAttribute("data-mode", state);
      badge.className = "firmware-filter-badge";
      span.className = "firmware-filter-label";
      span.textContent = options[index].title;
      updateFirmwareFilterChip(item, badge, span, state);
      item.appendChild(badge);
      item.appendChild(span);
      wrap.appendChild(item);
      item.onclick = function () {
        var nextState = nextFirmwareFilterMode(this.getAttribute("data-mode") || "ignore");
        var currentBadge = this.querySelector(".firmware-filter-badge");
        var currentLabel = this.querySelector(".firmware-filter-label");
        this.setAttribute("data-mode", nextState);
        app.state.firmwareFilterState[this.getAttribute("data-flag")] = nextState;
        updateFirmwareFilterChip(this, currentBadge, currentLabel, nextState);
      };
    }
  }

  function renderFirmwareBoardSelect(snapshot) {
    var select = byId("firmwareBoardSelect");
    var source = snapshot && snapshot.firmware_board ? snapshot.firmware_board : app.state.staticData.firmware_board;
    var options = source && source.options ? source.options : [];
    var selected = source && source.selected ? source.selected : "promicro";
    var index;
    if (!select) {
      return;
    }

    clearChildren(select);
    for (index = 0; index < options.length; index += 1) {
      appendOption(select, options[index].key, options[index].title, options[index].key === selected);
    }
  }

  function selectedFirmwareFilters() {
    var inputs = document.querySelectorAll(".firmware-filter-chip");
    var include = [];
    var exclude = [];
    var index;
    for (index = 0; index < inputs.length; index += 1) {
      var flag = inputs[index].getAttribute("data-flag");
      var mode = inputs[index].getAttribute("data-mode") || "ignore";
      app.state.firmwareFilterState[flag] = mode;
      if (mode === "include") {
        include.push(flag);
      } else if (mode === "exclude") {
        exclude.push(flag);
      }
    }
    return { include: include, exclude: exclude };
  }

  function nextFirmwareFilterMode(mode) {
    if (mode === "include") {
      return "exclude";
    }
    if (mode === "exclude") {
      return "ignore";
    }
    return "include";
  }

  function normalizeFirmwareFilterMode(mode) {
    if (mode === true) {
      return "include";
    }
    if (mode === "include" || mode === "exclude") {
      return mode;
    }
    return "ignore";
  }

  function updateFirmwareFilterChip(node, badge, label, mode) {
    node.className = "filter-chip firmware-filter-chip";
    if (mode === "include") {
      addClass(node, "is-include");
      badge.textContent = "+";
      badge.title = "Obrigatorio";
      label.title = "Deve existir no firmware";
      return;
    }
    if (mode === "exclude") {
      addClass(node, "is-exclude");
      badge.textContent = "-";
      badge.title = "Proibido";
      label.title = "Nao pode existir no firmware";
      return;
    }
    badge.textContent = "\u2022";
    badge.title = "Ignorado";
    label.title = "Nao influencia a busca";
  }

  function currentFirmwarePool() {
    if (app.state.firmwareMatches.length) {
      return app.state.firmwareMatches;
    }
    return app.state.staticData.firmware_catalog || [];
  }

  function findFirmwareRecord(name) {
    var pool = currentFirmwarePool();
    var index;
    for (index = 0; index < pool.length; index += 1) {
      if (pool[index].name === name) {
        return pool[index];
      }
    }
    return null;
  }

  function renderFirmwareSelect(preferredName) {
    var snapshot = app.state.snapshot || { flash_state: {} };
    var select = byId("firmwareSelect");
    var pool = currentFirmwarePool();
    var selected = "";
    var index;
    var matched = false;
    if (!select) {
      return;
    }

    if (preferredName) {
      selected = preferredName;
    } else if (select.value) {
      selected = select.value;
    }

    clearChildren(select);
    if (!pool.length) {
      appendOption(select, "", "Nenhum firmware encontrado", true);
      renderFirmwareDescription(snapshot, null);
      return;
    }

    for (index = 0; index < pool.length; index += 1) {
      var isSelected = pool[index].name === selected;
      if (isSelected) {
        matched = true;
      }
      appendOption(
        select,
        pool[index].name,
        pool[index].code + " - " + pool[index].folder,
        isSelected
      );
    }

    if (!matched) {
      select.value = pool[0].name;
    }

    renderFirmwareDescription(snapshot, findFirmwareRecord(select.value) || pool[0]);
  }

  function renderFirmwareDescription(snapshot, record) {
    var flash = snapshot.flash_state || {};
    var panel = byId("firmwareDescription");
    var log = byId("firmwareFlashLog");
    var recommendation = byId("firmwareRecommendationState");
    var perfect;

    if (!panel) {
      return;
    }

    if (!record) {
      panel.textContent = "Escolha um firmware para ver os recursos.";
    } else {
      perfect = !record.missing_flags || !record.missing_flags.length;
      panel.textContent =
        (record.description_pt || record.description_en || "Sem descricao.") +
        (record.minimum_app_version ? " Requer wheel control " + record.minimum_app_version + " ou mais novo." : "") +
        (record.matched_flags && record.matched_flags.length ? " Recursos atendidos: " + joinFlagTitles(record.matched_flags) + "." : "") +
        (!perfect ? " Recursos desejados que faltam: " + joinFlagTitles(record.missing_flags) + "." : "") +
        (record.excluded_flags && record.excluded_flags.length ? " Recursos proibidos encontrados: " + joinFlagTitles(record.excluded_flags) + "." : "") +
        (record.extra_flags && record.extra_flags.length ? " Extras presentes: " + joinFlagTitles(record.extra_flags) + "." : "");
    }

    if (recommendation) {
      if (!record) {
        recommendation.textContent = "Marque o que deve existir e o que nao pode existir para procurar o build mais compativel.";
      } else if (record.excluded_flags && record.excluded_flags.length) {
        recommendation.textContent = "Nao existe resultado limpo para esse filtro. Este build ainda traz: " + joinFlagTitles(record.excluded_flags) + ".";
      } else if (record.missing_flags && record.missing_flags.length) {
        recommendation.textContent = "Nao existe combinacao perfeita para esse filtro. Este build cobre " + record.match_count + " recurso(s) e nao possui: " + joinFlagTitles(record.missing_flags) + ".";
      } else {
        recommendation.textContent = "Build totalmente compativel com o filtro atual.";
      }
    }

    setText("firmwareSummaryPort", text(flash.bootloader_port, "Sem porta"), "Sem porta");
    setText("firmwareSummaryFirmware", record ? record.code + " - " + record.folder : "Nenhum", "Nenhum");
    setText("firmwareBootloaderPort", text(flash.bootloader_port, "Sem porta"), "Sem porta");
    setText("firmwareBaselineCount", String((flash.baseline_ports || []).length), "0");
    if (log) {
      log.value = text(flash.last_log, "");
    }
  }

  function paintWizardStep(id, state) {
    var node = byId(id);
    if (!node) {
      return;
    }
    node.className = "wizard-step";
    addClass(node, state);
  }

  function stepReady(snapshot, step) {
    var flash = snapshot.flash_state || {};
    var record = findFirmwareRecord(byId("firmwareSelect").value);
    if (step === 1) {
      return true;
    }
    if (step === 2) {
      return !!(flash.baseline_ports && flash.baseline_ports.length);
    }
    if (step === 3) {
      return !!flash.detected_bootloader_port;
    }
    if (step === 4) {
      return !!record;
    }
    return false;
  }

  function wizardNote(snapshot) {
    var flash = snapshot.flash_state || {};
    if (flash.wizard_stage === "baseline-captured") {
      return "Etapa 1 pronta. Agora pressione o botao vermelho da placa e avance para detectar o bootloader.";
    }
    if (flash.wizard_stage === "bootloader-detected") {
      return "Bootloader encontrado. Agora procure o firmware mais compativel e avance.";
    }
    if (flash.wizard_stage === "armed") {
      return "Gravacao armada. Pressione o botao vermelho de novo. Quando o bootloader reaparecer, a gravacao comeca sozinha.";
    }
    if (flash.wizard_stage === "flashing") {
      return "Bootloader reapareceu e a gravacao esta em andamento.";
    }
    if (flash.wizard_stage === "flash-complete") {
      return "Firmware gravado com sucesso. Voce pode iniciar outra gravacao agora.";
    }
    if (flash.wizard_stage === "flash-error" || flash.wizard_stage === "flash-timeout") {
      return "A gravacao falhou. Revise o log, volte etapas se necessario e tente novamente.";
    }
    if (app.state.firmwareUiStep === 2) {
      return "Entre no bootloader pelo botao vermelho e deixe o app capturar a nova porta.";
    }
    if (app.state.firmwareUiStep === 3) {
      return "Selecione as funcoes desejadas para o firmware e compare os builds disponiveis.";
    }
    if (app.state.firmwareUiStep === 4) {
      return "Na ultima etapa, o app fica armado esperando o bootloader reaparecer para gravar sozinho.";
    }
    return "Comece capturando as portas atuais.";
  }

  function renderFirmwareFooter(snapshot) {
    var flash = snapshot.flash_state || {};
    var cancelButton = byId("firmwareCancel");
    var nextButton = byId("firmwareNextStep");
    var prevButton = byId("firmwarePrevStep");
    var record = findFirmwareRecord(byId("firmwareSelect").value);
    var hasSearch = !!app.state.firmwareSearch;
    var step = app.state.firmwareUiStep;

    if (!nextButton || !prevButton) {
      return;
    }

    prevButton.disabled = step <= 1 || !!flash.busy;
    if (cancelButton) {
      cancelButton.disabled = !!flash.busy;
    }

    if (flash.wizard_stage === "flash-complete") {
      nextButton.textContent = "Nova gravacao";
      nextButton.disabled = false;
      return;
    }

    if (step === 1) {
      nextButton.textContent = flash.baseline_ports && flash.baseline_ports.length ? "Avancar" : "Capturar e avancar";
      nextButton.disabled = !!flash.busy;
      return;
    }
    if (step === 2) {
      nextButton.textContent = flash.detected_bootloader_port ? "Avancar" : "Detectar e avancar";
      nextButton.disabled = !!flash.busy || !(flash.baseline_ports && flash.baseline_ports.length);
      return;
    }
    if (step === 3) {
      nextButton.textContent = hasSearch && record ? "Avancar" : "Procurar firmware";
      nextButton.disabled = !!flash.busy;
      return;
    }

    nextButton.textContent = flash.busy ? "Aguardando bootloader..." : "Armar gravacao";
    nextButton.disabled = !!flash.busy || !flash.detected_bootloader_port || !record;
  }

  function renderFirmwareWizard(snapshot) {
    var flash = snapshot.flash_state || {};
    var selectedRecord = findFirmwareRecord(byId("firmwareSelect").value);
    var hasSearch = !!app.state.firmwareSearch;
    var baselineDone = !!(flash.baseline_ports && flash.baseline_ports.length);
    var detectedDone = !!flash.detected_bootloader_port;
    var step = app.state.firmwareUiStep;
    var index;

    if (step > 2 && !baselineDone) {
      step = 1;
    } else if (step > 3 && !detectedDone) {
      step = 2;
    } else if (step > 4 || (step === 4 && (!selectedRecord || !hasSearch))) {
      step = hasSearch && selectedRecord ? 4 : (detectedDone ? 3 : (baselineDone ? 2 : 1));
    }
    app.state.firmwareUiStep = step;

    for (index = 1; index <= 4; index += 1) {
      toggleHidden(byId("firmwarePage" + index), index !== step);
    }

    paintWizardStep("firmwareStep1", baselineDone ? "is-done" : (step === 1 ? "is-current" : "is-waiting"));
    paintWizardStep("firmwareStep2", detectedDone ? "is-done" : (step === 2 ? "is-current" : "is-waiting"));
    paintWizardStep("firmwareStep3", hasSearch && selectedRecord ? "is-done" : (step === 3 ? "is-current" : "is-waiting"));
    paintWizardStep("firmwareStep4", flash.wizard_stage === "flash-complete" ? "is-done" : (step === 4 ? "is-current" : "is-waiting"));

    setText("firmwareWizardNote", wizardNote(snapshot), "");
    renderPortsPreview(snapshot.ports || []);
    renderFirmwareDescription(snapshot, selectedRecord);
    renderFirmwareFooter(snapshot);
  }

  function fillProfileOptions(snapshot) {
    var selected = selectedProfileFile();
    var selectedProfile = null;
    var index;

    for (index = 0; index < snapshot.profiles.length; index += 1) {
      if (snapshot.profiles[index].file === selected) {
        selectedProfile = snapshot.profiles[index];
        break;
      }
    }

    setText(
      "profileOptionsHint",
      "",
      ""
    );
    renderProfileList(snapshot, selected);
    if (!byId("profileCreateName").value && snapshot.connected) {
      idleSet("profileCreateName", "perfil-" + new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-"));
    }

    setButtonState("profileCreateNew", snapshot.connected);
    setButtonState("profileImportButton", true);
  }

  function renderProfileList(snapshot, selected) {
    var wrap = byId("profileList");
    var index;
    if (!wrap) {
      return;
    }

    clearChildren(wrap);
    if (!snapshot.profiles.length) {
      var empty = document.createElement("div");
      empty.className = "note-panel";
      empty.textContent = "Nenhum perfil salvo ainda.";
      wrap.appendChild(empty);
      return;
    }

    for (index = 0; index < snapshot.profiles.length; index += 1) {
      wrap.appendChild(buildProfileListItem(snapshot.profiles[index], snapshot.profiles[index].file === selected));
    }
  }

  function buildProfileListItem(profile, active) {
    var row = document.createElement("div");
    var main = document.createElement("div");
    var button = document.createElement("button");
    var title = document.createElement("strong");
    var meta = document.createElement("small");
    var actions = document.createElement("div");

    row.className = "profile-list-item" + (active ? " active" : "");
    row.setAttribute("data-profile-file", profile.file);
    main.className = "profile-list-main";
    button.type = "button";
    button.className = "profile-list-select";
    title.textContent = profile.name;
    meta.textContent = (profile.firmware || "sem firmware marcado") + (profile.created_at ? " - " + profile.created_at : "");
    button.appendChild(title);
    button.appendChild(meta);
    main.appendChild(button);
    actions.className = "profile-list-actions";
    actions.appendChild(buildProfileActionButton("bi-pencil", "Renomear perfil", function () {
      renameProfilePrompt(profile);
    }));
    actions.appendChild(buildProfileActionButton("bi-copy", "Clonar perfil", function () {
      cloneProfile(profile.file);
    }));
    actions.appendChild(buildProfileActionButton("bi-box-arrow-up", "Exportar perfil", function () {
      exportProfile(profile.file);
    }));
    actions.appendChild(buildProfileActionButton("bi-trash", "Excluir perfil", function () {
      deleteProfile(profile.file);
    }, "danger"));
    button.onclick = function () {
      app.state.profileSelection = profile.file;
      byId("dockProfileSelect").value = profile.file;
      fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
    };
    row.appendChild(main);
    row.appendChild(actions);
    return row;
  }

  function buildProfileActionButton(iconClass, title, handler, extraClass) {
    var button = document.createElement("button");
    var icon = document.createElement("i");
    button.type = "button";
    button.className = "profile-row-action" + (extraClass ? " " + extraClass : "");
    button.title = title;
    button.setAttribute("aria-label", title);
    icon.className = "bi " + iconClass;
    button.appendChild(icon);
    button.onclick = function (event) {
      event.stopPropagation();
      handler();
    };
    return button;
  }

  function renameProfilePrompt(profile) {
    var newName = window.prompt("Novo nome para o perfil:", profile.name);
    if (!newName || !newName.trim()) {
      return;
    }
    callApi("rename_profile", [profile.file, newName.trim()]).then(function (result) {
      if (result && result.ok) {
        chooseProfileFromResult(result, newName.trim());
        fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
      }
    });
  }

  function cloneProfile(fileName) {
    callApi("clone_profile", [fileName]).then(function (result) {
      var preferredName = result && result.profile ? result.profile.name : "";
      if (result && result.ok) {
        chooseProfileFromResult(result, preferredName);
        fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
      }
    });
  }

  function exportProfile(fileName) {
    callApi("export_profile", [fileName]);
  }

  function deleteProfile(fileName) {
    if (!window.confirm("Excluir este perfil?")) {
      return;
    }
    callApi("delete_profile", [fileName]).then(function (result) {
      if (result && result.ok) {
        if (selectedProfileFile() === fileName) {
          app.state.profileSelection = "";
        }
        fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
      }
    });
  }

  function openProfileOptionsModal() {
    var snapshot = app.state.snapshot || { connected: false, profiles: [] };
    fillProfileOptions(snapshot);
    getModal("profileOptionsModal").show();
  }

  function openProfileJsonModal() {
    if (!hasSelectedProfile()) {
      return;
    }
    callApi("get_profile_detail", [selectedProfileFile()]).then(function (result) {
      if (!result || !result.ok || !result.profile) {
        return;
      }
      byId("profileModalFile").value = result.profile.file;
      byId("profileModalName").value = result.profile.name;
      byId("profileModalJson").value = result.profile.json_text;
      getModal("profileModal").show();
    });
  }

  function chooseProfileFromResult(result, preferredName) {
    var profiles = result && result.data && result.data.profiles ? result.data.profiles : [];
    var select = byId("dockProfileSelect");
    var index;
    for (index = 0; index < profiles.length; index += 1) {
      if (profiles[index].name === preferredName) {
        app.state.profileSelection = profiles[index].file;
        if (select) {
          select.value = profiles[index].file;
        }
        return;
      }
    }
  }

  function bindProfileOptionsModal() {
    byId("profileCreateNew").onclick = function () {
      var name = byId("profileCreateName").value;
      callApi("save_profile", [name]).then(function (result) {
        if (result && result.ok) {
          chooseProfileFromResult(result, name);
          fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
        }
      });
    };

    byId("profileImportButton").onclick = function () {
      callApi("import_profile").then(function (result) {
        var preferredName = result && result.profile ? result.profile.name : "";
        if (result && result.ok) {
          chooseProfileFromResult(result, preferredName);
          fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
        }
      });
    };
  }

  function bindProfileJsonModal() {
    byId("profileModalSave").onclick = function () {
      callApi("upsert_profile", [
        byId("profileModalFile").value,
        byId("profileModalName").value,
        byId("profileModalJson").value
      ]).then(function (result) {
        if (result && result.ok) {
          chooseProfileFromResult(result, byId("profileModalName").value);
          getModal("profileModal").hide();
        }
      });
    };
  }

  function openFirmwareWizard() {
    app.state.firmwareUiStep = 1;
    app.state.firmwareMatches = [];
    app.state.firmwareSearch = null;
    renderFirmwareSelect("");
    renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
  }

  function advanceFirmwareWizard() {
    var snapshot = app.state.snapshot || { flash_state: {} };
    var flash = snapshot.flash_state || {};
    var step = app.state.firmwareUiStep;
    var selectedRecord = findFirmwareRecord(byId("firmwareSelect").value);

    if (flash.wizard_stage === "flash-complete") {
      callApi("reset_flash_wizard").then(function () {
        app.state.firmwareUiStep = 1;
        app.state.firmwareMatches = [];
        app.state.firmwareSearch = null;
        renderFirmwareSelect("");
        renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
      });
      return;
    }

    if (step === 1) {
      if (flash.baseline_ports && flash.baseline_ports.length) {
        app.state.firmwareUiStep = 2;
        renderFirmwareWizard(snapshot);
      } else {
        callApi("capture_bootloader_baseline").then(function (result) {
          if (result && result.ok) {
            app.state.firmwareUiStep = 2;
            renderFirmwareWizard(app.state.snapshot || snapshot);
          }
        });
      }
      return;
    }

    if (step === 2) {
      if (flash.detected_bootloader_port) {
        app.state.firmwareUiStep = 3;
        renderFirmwareWizard(snapshot);
      } else {
        callApi("detect_bootloader_port").then(function (result) {
          if (result && result.ok) {
            app.state.firmwareUiStep = 3;
            renderFirmwareWizard(app.state.snapshot || snapshot);
          }
        });
      }
      return;
    }

    if (step === 3) {
      if (app.state.firmwareSearch && selectedRecord) {
        app.state.firmwareUiStep = 4;
        renderFirmwareWizard(snapshot);
      } else {
        callApi("recommend_firmwares", [selectedFirmwareFilters()]).then(function (result) {
          app.state.firmwareMatches = result && result.matches ? result.matches : [];
          app.state.firmwareSearch = result || null;
          renderFirmwareSelect(result && result.best ? result.best.name : "");
          if (result && result.best) {
            app.state.firmwareUiStep = 4;
          }
          renderFirmwareWizard(app.state.snapshot || snapshot);
        });
      }
      return;
    }

    if (step === 4 && selectedRecord) {
      callApi("arm_and_flash_firmware", [selectedRecord.name]);
    }
  }

  function retreatFirmwareWizard() {
    var snapshot = app.state.snapshot || { flash_state: {} };
    if ((snapshot.flash_state && snapshot.flash_state.busy) || app.state.firmwareUiStep <= 1) {
      return;
    }
    app.state.firmwareUiStep -= 1;
    renderFirmwareWizard(snapshot);
  }

  function cancelFirmwareWizard() {
    callApi("reset_flash_wizard").then(function () {
      app.state.firmwareUiStep = 1;
      app.state.firmwareMatches = [];
      app.state.firmwareSearch = null;
      getModal("firmwareModal").hide();
    });
  }

  function bindFirmwareModal() {
    byId("firmwareFindBest").onclick = function () {
      callApi("recommend_firmwares", [selectedFirmwareFilters()]).then(function (result) {
        app.state.firmwareMatches = result && result.matches ? result.matches : [];
        app.state.firmwareSearch = result || null;
        renderFirmwareSelect(result && result.best ? result.best.name : "");
        renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
      });
    };

    byId("firmwareCaptureBaseline").onclick = function () {
      callApi("capture_bootloader_baseline");
    };

    byId("firmwareDetectBootloader").onclick = function () {
      callApi("detect_bootloader_port");
    };

    byId("firmwareSelect").onchange = function () {
      renderFirmwareDescription(app.state.snapshot || { flash_state: {} }, findFirmwareRecord(this.value));
      renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
    };
    byId("firmwareFeaturesInfo").onclick = function () {
      renderFirmwareFeatureInfo();
      getModal("firmwareFeatureInfoModal").show();
    };
    byId("firmwareExplainInput").oninput = renderFirmwareFeatureInfo;

    byId("firmwareBoardSelect").onchange = function () {
      app.state.firmwareMatches = [];
      app.state.firmwareSearch = null;
      app.state.firmwareFilterState = {};
      callApi("set_firmware_board", [this.value]).then(function () {
        if (!hasApi()) {
          return;
        }
        window.pywebview.api.get_static_data().then(function (staticData) {
          app.state.staticData = staticData || app.state.staticData;
          renderFirmwareFeatureFilters();
          renderFirmwareBoardSelect(app.state.snapshot || {});
          renderFirmwareSelect("");
          renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
        });
      });
    };

    byId("firmwarePrevStep").onclick = retreatFirmwareWizard;
    byId("firmwareCancel").onclick = cancelFirmwareWizard;
    byId("firmwareNextStep").onclick = advanceFirmwareWizard;

    byId("firmwareModal").addEventListener("show.bs.modal", function () {
      openFirmwareWizard();
    });
  }

  function bindWindowSettings() {
    byId("connectionWindowSettings").onclick = function () {
      applyWindowSettings();
      getModal("windowSettingsModal").show();
    };

    byId("windowThemeSelect").onchange = function () {
      app.state.windowSettings.theme = this.value || "default";
      applyWindowSettings();
      persistWindowSettings();
    };

    byId("windowFontScaleSelect").onchange = function () {
      app.state.windowSettings.fontScale = this.value || "default";
      applyWindowSettings();
      persistWindowSettings();
    };

    byId("windowSettingsReset").onclick = function () {
      app.state.windowSettings.theme = "default";
      app.state.windowSettings.fontScale = "default";
      applyWindowSettings();
      persistWindowSettings();
    };
  }

  function bindDock() {
    byId("dockRefreshPorts").onclick = function () {
      callApi("refresh_ports");
    };

    byId("dockConnectToggle").onclick = function () {
      if (app.state.snapshot && app.state.snapshot.connected) {
        callApi("disconnect").then(function () {
          activateTab("connection");
        });
        return;
      }
      callApi("connect", [byId("dockPortSelect").value]).then(function (result) {
        if (result && result.ok) {
          activateTab("wheel");
        }
      });
    };

    byId("dockSaveEeprom").onclick = function () {
      clearEepromAutosave();
      callApi("run_action", ["save_eeprom"]);
    };

    byId("dockProfileEdit").onclick = openProfileOptionsModal;

    byId("dockPortSelect").onchange = function () {
      renderFooterLocks(app.state.snapshot || { connected: false, capabilities: {}, profiles: [] });
    };

    byId("dockProfileSelect").onchange = function () {
      app.state.profileSelection = this.value;
      renderFooterLocks(app.state.snapshot || { connected: false, capabilities: {}, profiles: [] });
      if (this.value && app.state.snapshot && app.state.snapshot.connected) {
        callApi("apply_profile", [this.value]);
      }
    };
  }

  function renderFirmwareFeatureInfo() {
    var wrap = byId("firmwareFeatureInfoList");
    var output = byId("firmwareExplainResult");
    var options = app.state.staticData.firmware_feature_options || [];
    var catalog = app.state.staticData.firmware_catalog || [];
    var query = (byId("firmwareExplainInput").value || "").toLowerCase().replace(/[^0-9a-z]/g, "");
    var matchedRecord = null;
    var flags = [];

    app.clearChildren(wrap);
    if (query) {
      matchedRecord = catalog.find(function (item) {
        return item.code === query || item.name.toLowerCase() === query || ("fw-v" + item.code) === query;
      }) || null;
      if (matchedRecord) {
        flags = matchedRecord.flags || [];
        output.textContent = (matchedRecord.description_pt || matchedRecord.description_en || "Firmware encontrado.") + " Pasta: " + matchedRecord.folder + ".";
      } else {
        flags = query.replace(/^\d+/, "").split("").filter(function (flag, index, array) {
          return flag && array.indexOf(flag) === index;
        });
        output.textContent = flags.length ? "Interpretando as flags digitadas." : "Digite um codigo de firmware ou uma sequencia de flags para ver a traducao.";
      }
    } else {
      output.textContent = "Digite um codigo de firmware ou uma sequencia de flags para ver a traducao.";
      flags = options.map(function (item) { return item.flag; });
    }

    options.forEach(function (item) {
      if (flags.indexOf(item.flag) === -1 && query) {
        return;
      }
      var note = document.createElement("div");
      note.className = "note";
      note.textContent = item.title + ": " + item.description;
      wrap.appendChild(note);
    });
  }

  function registerTab(name, module) {
    app.tabs[name] = module;
  }

  function render(snapshot) {
    var tabName;
    app.state.snapshot = snapshot;
    renderPortSelects(snapshot);
    renderProfiles(snapshot);
    renderSummary(snapshot);
    lockTabs(snapshot);
    renderFooterLocks(snapshot);
    renderFirmwareBoardSelect(snapshot);
    renderFirmwareFeatureFilters();
    renderFirmwareSelect();
    renderFirmwareWizard(snapshot);
    fillProfileOptions(snapshot);

    for (tabName in app.tabs) {
      if (app.tabs.hasOwnProperty(tabName) && app.tabs[tabName].render) {
        app.tabs[tabName].render(snapshot, app);
      }
    }
  }

  function shouldScheduleEepromSave(method, result) {
    if (!result || !result.ok || !result.data || !result.data.connected) {
      return false;
    }
    if (!(result.data.capabilities && result.data.capabilities.supports_save)) {
      return false;
    }
    return [
      "update_basic_settings",
      "update_ffb_settings",
      "update_desktop_effects",
      "update_output_settings",
      "update_shifter_settings",
      "update_manual_calibration",
      "apply_profile"
    ].indexOf(method) !== -1;
  }

  function scheduleEepromAutosave() {
    var snapshot = app.state.snapshot || {};
    if (!(snapshot.connected && snapshot.capabilities && snapshot.capabilities.supports_save)) {
      return;
    }
    clearEepromAutosaveTimerOnly();
    app.state.eepromSaveDeadline = Date.now() + 10000;
    app.state.eepromSaveTimer = window.setTimeout(function () {
      clearEepromAutosaveTimerOnly();
      callApi("run_action", ["save_eeprom"]);
    }, 10000);
    if (!app.state.eepromSaveTick) {
      app.state.eepromSaveTick = window.setInterval(function () {
        updateEepromSaveButton(app.state.snapshot || {});
      }, 100);
    }
    updateEepromSaveButton(snapshot);
  }

  function clearEepromAutosaveTimerOnly() {
    if (app.state.eepromSaveTimer) {
      window.clearTimeout(app.state.eepromSaveTimer);
      app.state.eepromSaveTimer = null;
    }
  }

  function clearEepromAutosave() {
    clearEepromAutosaveTimerOnly();
    app.state.eepromSaveDeadline = 0;
    if (app.state.eepromSaveTick) {
      window.clearInterval(app.state.eepromSaveTick);
      app.state.eepromSaveTick = null;
    }
    updateEepromSaveButton(app.state.snapshot || {});
  }

  function updateEepromSaveButton(snapshot) {
    var button = byId("dockSaveEeprom");
    var remaining;
    var total;
    var progress;
    if (!button) {
      return;
    }
    button.style.removeProperty("--save-progress");
    removeClass(button, "autosave-pending");
    if (!(snapshot.connected && snapshot.capabilities && snapshot.capabilities.supports_save)) {
      button.textContent = "Salvar EEPROM";
      return;
    }
    if (!app.state.eepromSaveDeadline) {
      button.textContent = "Salvar EEPROM";
      return;
    }
    remaining = Math.max(0, app.state.eepromSaveDeadline - Date.now());
    total = 10000;
    progress = remaining / total;
    if (remaining <= 0) {
      button.textContent = "Salvando EEPROM...";
      addClass(button, "autosave-pending");
      button.style.setProperty("--save-progress", "0%");
      return;
    }
    addClass(button, "autosave-pending");
    button.style.setProperty("--save-progress", (progress * 100).toFixed(1) + "%");
    button.textContent = "Salvar EEPROM (" + Math.ceil(remaining / 1000) + "s)";
  }

  function hydrateFromApi() {
    if (!hasApi()) {
      return;
    }

    window.pywebview.api.get_static_data().then(function (staticData) {
      app.state.staticData = staticData || app.state.staticData;
      return window.pywebview.api.get_snapshot();
    }).then(function (snapshot) {
      app.state.apiReady = true;
      render(snapshot);
      return callApi("refresh_ports");
    }).then(scheduleNextSnapshotPoll);
  }

  function currentPollIntervalMs() {
    if (!app.state.snapshot || !app.state.snapshot.connected) {
      return 900;
    }
    if (app.state.currentTab === "serial" || app.state.currentTab === "shifter") {
      return 220;
    }
    if (app.state.currentTab === "wheel" || app.state.currentTab === "pedals" || app.state.currentTab === "ffb") {
      return 360;
    }
    return 700;
  }

  function scheduleNextSnapshotPoll() {
    if (app.state.pollRequestHandle) {
      window.clearTimeout(app.state.pollRequestHandle);
    }
    app.state.pollRequestHandle = window.setTimeout(requestSnapshotPoll, currentPollIntervalMs());
  }

  function requestSnapshotPoll() {
    if (!hasApi()) {
      scheduleNextSnapshotPoll();
      return;
    }
    if (app.state.pollInFlight) {
      scheduleNextSnapshotPoll();
      return;
    }
    app.state.pollInFlight = true;
    window.pywebview.api.get_snapshot().then(
      function (snapshot) {
        render(snapshot);
      },
      function (error) {
        feedback(String(error), "error");
      }
    ).finally(function () {
      app.state.pollInFlight = false;
      scheduleNextSnapshotPoll();
    });
  }

  function waitForApi() {
    if (app.state.apiReady || app.state.apiWaitHandle) {
      return;
    }
    if (hasApi()) {
      hydrateFromApi();
      return;
    }
    app.state.apiWaitHandle = window.setInterval(function () {
      if (!hasApi()) {
        return;
      }
      window.clearInterval(app.state.apiWaitHandle);
      app.state.apiWaitHandle = null;
      hydrateFromApi();
    }, 250);
  }

  function bootstrap() {
    var tabName;
    if (app.state.booted) {
      waitForApi();
      return;
    }
    app.state.booted = true;

    bindTabs();
    bindHelpTriggers();
    bindDock();
    bindProfileOptionsModal();
    bindProfileJsonModal();
    bindFirmwareModal();
    bindWindowSettings();
    loadWindowSettings();

    for (tabName in app.tabs) {
      if (app.tabs.hasOwnProperty(tabName) && app.tabs[tabName].bind) {
        app.tabs[tabName].bind(app);
      }
    }
    waitForApi();
  }

  app.byId = byId;
  app.text = text;
  app.setText = setText;
  app.clearChildren = clearChildren;
  app.idleSet = idleSet;
  app.idleCheck = idleCheck;
  app.percent = percent;
  app.hex4 = hex4;
  app.boolText = boolText;
  app.callApi = callApi;
  app.feedback = feedback;
  app.registerTab = registerTab;
  app.activateTab = activateTab;
  app.render = render;
  app.toggleHidden = toggleHidden;
  app.getModal = getModal;
  app.openHelp = openHelp;
  app.state = app.state;

  window.BRWheelApp = app;
  if (document.readyState === "complete" || document.readyState === "interactive") {
    bootstrap();
  } else {
    window.addEventListener("DOMContentLoaded", bootstrap);
  }
  window.addEventListener("load", bootstrap);
  window.addEventListener("pywebviewready", bootstrap);
}());
