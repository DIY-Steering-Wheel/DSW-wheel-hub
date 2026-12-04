(function () {
  var module = {};
  var pedals = ["brake", "accel", "clutch", "hbrake"];
  var pedalAxisMap = {
    brake: "y",
    accel: "z",
    clutch: "rx",
    hbrake: "ry"
  };

  module.state = {
    draft: null,
    timer: null,
    sending: Promise.resolve(),
    brakePressureDraft: null
  };

  module.bind = function (app) {
    app.byId("pedalsRecalibrate").onclick = function () {
      app.callApi("run_action", ["recalibrate_pedals"]);
    };
    app.byId("pedalsResetDraft").onclick = function () {
      module.state.draft = null;
      if (module.state.timer) {
        window.clearTimeout(module.state.timer);
        module.state.timer = null;
      }
      if (app.state.snapshot) {
        module.render(app.state.snapshot, app);
      }
    };

    pedals.forEach(function (pedal) {
      bindDualRange(pedal);
    });
    bindBrakePressure();
  };

  module.render = function (snapshot, app) {
    var title = "Sem leitura da base";
    var text = "Conecte a base para carregar o modo de pedal e os ajustes disponiveis.";
    if (!snapshot.connected) {
      module.state.draft = null;
      module.state.brakePressureDraft = null;
      if (module.state.timer) {
        window.clearTimeout(module.state.timer);
        module.state.timer = null;
      }
    }
    var values = module.state.draft || snapshot.manual_calibration;

    if (snapshot.connected) {
      title = snapshot.capabilities.pedal_calibration === "Automatica" ? "Pedais com autocalibracao" : "Pedais com calibracao manual";
      text = "Escala atual do freio: " + snapshot.settings.brake_pressure + ". ";
      if (snapshot.capabilities.has_load_cell) {
        text += "Freio configurado com load cell HX711. ";
      } else {
        text += "Freio configurado sem load cell; o ajuste atua no balanceamento de PWM. ";
      }
      if (snapshot.capabilities.has_ads1015) {
        text += "ADS1015 detectado.";
      } else if (snapshot.capabilities.has_averaging) {
        text += "Media analogica habilitada nas entradas.";
      } else {
        text += "Leitura analogica direta pela placa.";
      }
    }

    app.setText("pedalsModeTitle", title, "");
    app.setText("pedalsModeText", text, "");
    app.setText("pedalsBrakePressureLabel", app.text(snapshot.settings.brake_pressure_label, "Escala do freio"), "Escala do freio");
    app.setText("pedalsBrakePressureFieldLabel", app.text(snapshot.settings.brake_pressure_label, "Escala do freio"), "Escala do freio");
    app.setText(
      "pedalsBrakePressureHint",
      snapshot.capabilities.has_load_cell
        ? "Em load cell, esse controle ajusta a escala/pressao do freio e muda o quanto de forca fisica vira sinal util."
        : "Em PWM balance, esse controle corrige o equilibrio entre os lados da saida PWM para compensar diferencas do driver ou do motor.",
      ""
    );
    app.setText("pedalsBrakePressure", app.text(snapshot.settings.brake_pressure, "-"), "-");
    app.setText("pedalsCalibration", app.text(snapshot.capabilities.pedal_calibration, "-"), "-");
    app.setText("pedalsLoadCell", app.boolText(snapshot.capabilities.has_load_cell), "-");
    app.setText("pedalsAds", app.boolText(snapshot.capabilities.has_ads1015), "-");
    app.idleSet("pedalsBrakePressureInput", module.state.brakePressureDraft !== null ? module.state.brakePressureDraft : snapshot.settings.brake_pressure);
    app.idleSet("pedalsBrakePressureRange", module.state.brakePressureDraft !== null ? module.state.brakePressureDraft : snapshot.settings.brake_pressure);
    app.byId("pedalsBrakePressureInput").max = "255";
    app.byId("pedalsBrakePressureRange").max = "255";
    app.toggleHidden(app.byId("pedalsBrakePressureField"), !snapshot.capabilities.supports_brake_scaling);

    app.toggleHidden(app.byId("pedalsManualCard"), !snapshot.manual_calibration.available);
    renderDualRange("brake", values.brake_min, values.brake_max);
    renderDualRange("accel", values.accel_min, values.accel_max);
    renderDualRange("clutch", values.clutch_min, values.clutch_max);
    renderDualRange("hbrake", values.hbrake_min, values.hbrake_max);

    app.byId("pedalsRecalibrate").disabled = !snapshot.connected || !snapshot.capabilities.supports_pedal_reset;
  };

  function ensureDraft() {
    if (!module.state.draft && window.BRWheelApp.state.snapshot) {
      module.state.draft = {
        brake_min: window.BRWheelApp.state.snapshot.manual_calibration.brake_min,
        brake_max: window.BRWheelApp.state.snapshot.manual_calibration.brake_max,
        accel_min: window.BRWheelApp.state.snapshot.manual_calibration.accel_min,
        accel_max: window.BRWheelApp.state.snapshot.manual_calibration.accel_max,
        clutch_min: window.BRWheelApp.state.snapshot.manual_calibration.clutch_min,
        clutch_max: window.BRWheelApp.state.snapshot.manual_calibration.clutch_max,
        hbrake_min: window.BRWheelApp.state.snapshot.manual_calibration.hbrake_min,
        hbrake_max: window.BRWheelApp.state.snapshot.manual_calibration.hbrake_max
      };
    }
  }

  function bindDualRange(prefix) {
    var minNumber = window.BRWheelApp.byId("pedals" + cap(prefix) + "Min");
    var maxNumber = window.BRWheelApp.byId("pedals" + cap(prefix) + "Max");
    var minRange = window.BRWheelApp.byId("pedals" + cap(prefix) + "MinRange");
    var maxRange = window.BRWheelApp.byId("pedals" + cap(prefix) + "MaxRange");

    function updateBound(input, bound, value) {
      ensureDraft();
      var minKey = prefix + "_min";
      var maxKey = prefix + "_max";
      var draft = Object.assign({}, module.state.draft);
      var setting = bound === "min" ? minKey : maxKey;
      if (!Number.isFinite(value)) {
        input.value = draft[setting];
        return;
      }
      draft[setting] = bound === "min"
        ? Math.max(0, Math.min(Math.round(value), draft[maxKey]))
        : Math.max(draft[minKey], Math.min(Math.round(value), currentAnalogLimit()));
      module.state.draft = draft;
      input.value = draft[setting];
      renderDualRange(prefix, draft[minKey], draft[maxKey]);
      queueSend();
    }

    minNumber.onchange = function () { updateBound(this, "min", this.valueAsNumber); };
    maxNumber.onchange = function () { updateBound(this, "max", this.valueAsNumber); };
    minRange.oninput = function () { updateBound(this, "min", this.valueAsNumber); };
    maxRange.oninput = function () { updateBound(this, "max", this.valueAsNumber); };

    var shell = minRange.parentElement;
    shell.addEventListener("pointerdown", function (event) {
      if (event.target !== shell || event.button !== 0) {
        return;
      }
      var track = shell.querySelector(".dual-range-track").getBoundingClientRect();
      var fraction = Math.max(0, Math.min(1, (event.clientX - track.left) / track.width));
      var value = Math.round(fraction * currentAnalogLimit());
      var midpoint = (minRange.valueAsNumber + maxRange.valueAsNumber) / 2;
      var bound = value <= midpoint ? "min" : "max";
      var input = bound === "min" ? minRange : maxRange;
      input.focus();
      updateBound(input, bound, value);
    });
  }

  function queueSend() {
    if (module.state.timer) {
      window.clearTimeout(module.state.timer);
    }
    var draft = module.state.draft;
    module.state.timer = window.setTimeout(function () {
      module.state.timer = null;
      module.state.sending = module.state.sending.then(function () {
        if (module.state.draft !== draft) {
          return;
        }
        return window.BRWheelApp.callApi("update_manual_calibration", [draft]).then(function (result) {
          if (result && result.ok && module.state.draft === draft) {
            module.state.draft = null;
          }
        });
      });
    }, 220);
  }

  function bindBrakePressure() {
    var numberInput = window.BRWheelApp.byId("pedalsBrakePressureInput");
    var rangeInput = window.BRWheelApp.byId("pedalsBrakePressureRange");

    function submit(value) {
      var nextValue = Math.max(1, Math.min(255, Number(value || 0)));
      module.state.brakePressureDraft = nextValue;
      numberInput.value = nextValue;
      rangeInput.value = nextValue;
      window.BRWheelApp.callApi("update_basic_settings", [{ brake_pressure: nextValue }]).then(function (result) {
        if (result && result.ok) {
          module.state.brakePressureDraft = null;
        }
      });
    }

    numberInput.oninput = function () {
      rangeInput.value = numberInput.value;
      submit(numberInput.value);
    };
    rangeInput.oninput = function () {
      numberInput.value = rangeInput.value;
      submit(rangeInput.value);
    };
  }

  function renderDualRange(prefix, minValue, maxValue) {
    var analogLimit = currentAnalogLimit();
    var start = Math.max(0, Math.min(analogLimit, Number(minValue), Number(maxValue)));
    var end = Math.max(start, Math.min(analogLimit, Math.max(Number(minValue), Number(maxValue))));
    var title = "pedals" + cap(prefix);
    var fill = window.BRWheelApp.byId(title + "Fill");
    var live = window.BRWheelApp.byId(title + "Live");
    var liveValue = currentAxisValue(pedalAxisMap[prefix]);
    window.BRWheelApp.byId(title + "Min").max = String(analogLimit);
    window.BRWheelApp.byId(title + "Max").max = String(analogLimit);
    window.BRWheelApp.byId(title + "MinRange").max = String(analogLimit);
    window.BRWheelApp.byId(title + "MaxRange").max = String(analogLimit);
    window.BRWheelApp.idleSet(title + "Min", start);
    window.BRWheelApp.idleSet(title + "Max", end);
    window.BRWheelApp.byId(title + "MinRange").value = start;
    window.BRWheelApp.byId(title + "MaxRange").value = end;
    window.BRWheelApp.setText(title + "RangeLabel", start + " - " + end, "");

    if (fill) {
      fill.style.left = (start / analogLimit * 100) + "%";
      fill.style.width = Math.max(0, ((end - start) / analogLimit * 100)) + "%";
    }
    if (live) {
      live.style.left = (Math.max(0, Math.min(analogLimit, liveValue)) / analogLimit * 100) + "%";
    }
  }

  function currentAxisValue(axisId) {
    var monitor = window.BRWheelApp.state.snapshot && window.BRWheelApp.state.snapshot.device_monitor;
    var axes = monitor && monitor.axes ? monitor.axes : [];
    var index;
    for (index = 0; index < axes.length; index += 1) {
      if (String(axes[index].id || "").toLowerCase() === String(axisId || "").toLowerCase()) {
        return Math.round((Number(axes[index].value || 0) / 100) * currentAnalogLimit());
      }
    }
    return 0;
  }

  function cap(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function currentAnalogLimit() {
    var snapshot = window.BRWheelApp.state.snapshot;
    return snapshot && snapshot.capabilities && snapshot.capabilities.analog_resolution ? Number(snapshot.capabilities.analog_resolution) : 1023;
  }

  window.BRWheelApp.registerTab("pedals", module);
}());
