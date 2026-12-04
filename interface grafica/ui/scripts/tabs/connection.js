(function () {
  var module = {};
  var renderedPrograms;
  var programIcons = {
    "DIView.exe": "DIView.png",
    "DXTweak2.exe": "DXTweak2.png",
    "fedit.exe": "fedit.png",
    "WheelCheck.exe": "WheelCheck.png"
  };
  var wiringCategories = {
    diagram: "Diagrama",
    component: "Componente",
    reference: "Referência"
  };
  var wiringState = {
    selectedFile: "",
    zoom: 1,
    type: "all",
    search: ""
  };

  module.bind = function (app) {
    app.byId("connectionRefreshSnapshot").onclick = function () {
      app.callApi("load_device_snapshot");
    };

    app.byId("connectionOpenFirmware").onclick = function () {
      app.getModal("firmwareModal").show();
    };

    app.byId("connectionOpenWirings").onclick = function () {
      app.getModal("wiringModal").show();
    };

    app.byId("wiringOpenExternal").onclick = function () {
      var selected = currentWiring(app);
      if (!selected) {
        return;
      }
      app.callApi("open_wiring_file", [selected.file]);
    };

    app.byId("wiringZoomIn").onclick = function () {
      updateZoom(0.1, app);
    };

    app.byId("wiringZoomOut").onclick = function () {
      updateZoom(-0.1, app);
    };

    app.byId("wiringZoomReset").onclick = function () {
      wiringState.zoom = 1;
      renderWiringZoom(app);
    };

    app.byId("wiringType").onchange = function () {
      wiringState.type = this.value;
      renderWiringModal(app);
    };

    app.byId("wiringSearch").oninput = function () {
      wiringState.search = this.value || "";
      renderWiringModal(app);
    };

    app.byId("wiringModal").addEventListener("show.bs.modal", function () {
      renderWiringModal(app);
    });
  };

  module.render = function (snapshot, app) {
    var hasConnection = !!snapshot.connected;
    app.setText("connectionFirmware", app.text(snapshot.firmware.version, "-"), "-");
    app.setText("connectionBoard", app.text(snapshot.capabilities.board_family, "-"), "-");
    app.setText("connectionActivePort", app.text(snapshot.connection.port, "-"), "-");
    app.setText("connectionState", app.text(snapshot.diagnostics.controller_state_label, "-"), "-");
    app.setText("connectionEncoder", app.text(snapshot.capabilities.encoder, "-"), "-");
    app.setText("connectionOutput", app.text(snapshot.capabilities.output, "-"), "-");
    app.setText("connectionButtons", app.text(snapshot.capabilities.button_capacity, "-"), "-");
    if (snapshot.connection.vid && snapshot.connection.pid) {
      app.setText("connectionVidPid", app.hex4(snapshot.connection.vid) + ":" + app.hex4(snapshot.connection.pid), "-");
    } else {
      app.setText("connectionVidPid", "-", "-");
    }
    app.toggleHidden(app.byId("connectionEmptyState"), hasConnection);
    app.toggleHidden(app.byId("connectionSpecList"), !hasConnection);
    app.toggleHidden(app.byId("connectionDetails"), !hasConnection);
    if (hasConnection) {
      renderDetails(snapshot, app);
    } else {
      app.clearChildren(app.byId("connectionDetails"));
    }
    renderTools(app);
    app.byId("connectionOpenWirings").disabled = !(((app.state.staticData && app.state.staticData.wiring_files) || []).length);
  };

  function renderDetails(snapshot, app) {
    var wrap = app.byId("connectionDetails");
    var details = [
      "Descricao USB: " + app.text(snapshot.connection.description, "-"),
      "Fabricante: " + app.text(snapshot.connection.manufacturer, "-"),
      "Produto: " + app.text(snapshot.connection.product, "-"),
      "Calibracao de pedais: " + app.text(snapshot.capabilities.pedal_calibration, "-"),
      "Shifter XY: " + app.boolText(snapshot.capabilities.supports_xy_shifter),
      "2 eixos FFB: " + app.boolText(snapshot.capabilities.has_two_ffb_axis),
      "Selecao de eixo xFFB: " + app.boolText(snapshot.capabilities.supports_axis_select),
      "Flags detectadas: " + ((snapshot.capabilities.flag_titles || []).length ? snapshot.capabilities.flag_titles.join(", ") : "-")
    ];
    var index;
    app.clearChildren(wrap);
    for (index = 0; index < details.length; index += 1) {
      var note = document.createElement("div");
      note.className = "note";
      note.textContent = details[index];
      wrap.appendChild(note);
    }
  }

  function renderTools(app) {
    var wrap = app.byId("connectionTools");
    var programs = (app.state.staticData && app.state.staticData.misc_programs) || [];
    var index;
    if (programs === renderedPrograms) {
      return;
    }
    renderedPrograms = programs;
    app.clearChildren(wrap);
    for (index = 0; index < programs.length; index += 1) {
      wrap.appendChild(buildToolCard(programs[index], app));
    }
    if (!programs.length) {
      var note = document.createElement("div");
      note.className = "note-panel";
      note.textContent = "Nenhum utilitario auxiliar encontrado na pasta local.";
      wrap.appendChild(note);
    }
  }

  function buildToolCard(tool, app) {
    var card = document.createElement("button");
    var body = document.createElement("span");
    var title = document.createElement("strong");
    var desc = document.createElement("small");
    var icon;
    card.type = "button";
    card.className = "tool-card program-tool-card";
    if (Object.prototype.hasOwnProperty.call(programIcons, tool.file)) {
      icon = document.createElement("img");
      icon.className = "program-tool-icon";
      icon.src = "assets/programs/" + programIcons[tool.file];
      icon.alt = "";
      card.appendChild(icon);
    }
    title.textContent = tool.title;
    desc.textContent = tool.description;
    body.appendChild(title);
    body.appendChild(desc);
    card.appendChild(body);
    card.onclick = function () {
      app.callApi("launch_misc_program", [tool.file]);
    };
    return card;
  }

  function normalizeWiringSearch(value) {
    return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function availableWirings(app) {
    var items = (app.state.staticData && app.state.staticData.wiring_files) || [];
    var query = normalizeWiringSearch(wiringState.search.trim());
    return items.filter(function (item) {
      var filter = wiringState.type;
      var matchesType = filter === "all" || (filter === "image" ? item.preview_type === "image" : item.category === filter);
      return matchesType && normalizeWiringSearch(item.title + " " + item.file).includes(query);
    });
  }

  function currentWiring(app) {
    return availableWirings(app).find(function (item) { return item.file === wiringState.selectedFile; });
  }

  function selectWiring(item) {
    var name = item ? item.file : "";
    if (name !== wiringState.selectedFile) {
      wiringState.selectedFile = name;
      wiringState.zoom = 1;
    }
  }

  function updateZoom(delta, app) {
    wiringState.zoom = Math.max(0.5, Math.min(3, Number((wiringState.zoom + delta).toFixed(2))));
    renderWiringZoom(app);
  }

  function renderWiringModal(app) {
    var items = availableWirings(app);
    var selected = currentWiring(app) || items[0];
    selectWiring(selected);
    renderWiringList(items, app);
    renderWiringPreview(selected, app);
  }

  function renderWiringList(items, app) {
    var wrap = app.byId("wiringList");
    var index;
    var scrollTop = wrap ? wrap.scrollTop : 0;
    app.setText("wiringFileCount", items.length + (items.length === 1 ? " arquivo" : " arquivos"), "");
    app.clearChildren(wrap);
    if (!items.length) {
      var empty = document.createElement("div");
      empty.className = "note-panel";
      empty.textContent = "Nenhum arquivo corresponde à busca.";
      wrap.appendChild(empty);
      return;
    }

    for (index = 0; index < items.length; index += 1) {
      wrap.appendChild(buildWiringListItem(items[index], app));
    }
    if (wrap) {
      wrap.scrollTop = scrollTop;
    }
  }

  function buildWiringListItem(item, app) {
    var button = document.createElement("button");
    var title = document.createElement("strong");
    var meta = document.createElement("small");
    var format = item.extension.slice(1).toUpperCase();
    button.type = "button";
    button.className = "wiring-list-item" + (item.file === wiringState.selectedFile ? " active" : "");
    title.textContent = item.title;
    meta.textContent = wiringCategories[item.category] + " · " + format + (item.preview_available ? "" : " · Abertura externa");
    button.setAttribute("aria-pressed", String(item.file === wiringState.selectedFile));
    button.appendChild(title);
    button.appendChild(meta);
    button.onclick = function () {
      selectWiring(item);
      var buttons = app.byId("wiringList").querySelectorAll(".wiring-list-item");
      buttons.forEach(function (node) {
        node.classList.toggle("active", node === button);
        node.setAttribute("aria-pressed", String(node === button));
      });
      renderWiringPreview(item, app);
    };
    return button;
  }

  function renderWiringZoom(app) {
    var image = app.byId("wiringPreview").querySelector("img");
    app.byId("wiringZoomReset").textContent = Math.round(wiringState.zoom * 100) + "%";
    if (image) {
      image.style.width = Math.round(wiringState.zoom * 100) + "%";
    }
  }

  function renderWiringPreview(selected, app) {
    var wrap = app.byId("wiringPreview");
    var title = app.byId("wiringPreviewTitle");
    var external = app.byId("wiringOpenExternal");
    var zoomIn = app.byId("wiringZoomIn");
    var zoomOut = app.byId("wiringZoomOut");
    var zoomReset = app.byId("wiringZoomReset");
    var isImage = !!selected && selected.preview_type === "image";

    app.clearChildren(wrap);
    wrap.scrollTop = 0;
    wrap.scrollLeft = 0;
    external.disabled = !selected;
    zoomIn.disabled = !isImage;
    zoomOut.disabled = !isImage;
    zoomReset.disabled = !isImage;
    renderWiringZoom(app);
    if (!selected) {
      wrap.className = "wiring-preview-empty";
      wrap.textContent = "Selecione um arquivo na lista para visualizar o diagrama aqui.";
      title.textContent = "Selecione um diagrama";
      return;
    }

    title.textContent = selected.title;
    if (isImage) {
      wrap.className = "wiring-preview-shell";
      var image = document.createElement("img");
      image.src = selected.file_uri;
      image.alt = selected.title;
      image.onerror = function () {
        if (image.parentNode === wrap) {
          wrap.className = "wiring-preview-message";
          wrap.textContent = "Não foi possível carregar a imagem. Use Abrir externamente.";
          zoomIn.disabled = zoomOut.disabled = zoomReset.disabled = true;
        }
      };
      wrap.appendChild(image);
      renderWiringZoom(app);
      return;
    }

    if (selected.preview_type === "pdf") {
      wrap.className = "wiring-preview-shell";
      var frame = document.createElement("iframe");
      frame.src = selected.file_uri;
      frame.title = selected.title;
      wrap.appendChild(frame);
      return;
    }

    if (selected.preview_type === "text") {
      wrap.className = "wiring-preview-shell";
      var content = document.createElement("pre");
      content.textContent = selected.preview_text;
      wrap.appendChild(content);
      return;
    }

    wrap.className = "wiring-preview-message";
    wrap.appendChild(buildUnsupportedMessage(selected));
  }

  function buildUnsupportedMessage(selected) {
    var box = document.createElement("div");
    var title = document.createElement("strong");
    var text = document.createElement("div");
    title.textContent = "Prévia indisponível para " + (selected.extension.slice(1).toUpperCase() || "este formato") + ".";
    text.textContent = "Use Abrir externamente para abrir o arquivo no programa padrão do Windows.";
    box.appendChild(title);
    box.appendChild(text);
    return box;
  }

  window.BRWheelApp.registerTab("connection", module);
}());
