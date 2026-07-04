(function () {
  var module = {};

  module.bind = function (app) {
    function sendCommand() {
      app.callApi("send_raw", [app.byId("serialRawInput").value]);
    }

    app.byId("serialRawSend").onclick = sendCommand;
    app.byId("serialRawInput").addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendCommand();
      }
    });
  };

  module.render = function (snapshot, app) {
    var wrap = app.byId("serialHistory");
    var feedback = app.byId("serialFeedback");
    var index;
    app.clearChildren(wrap);

    if (snapshot.connected) {
      app.setText("serialFeedback", "Conectado", "");
      feedback.className = "serial-connection-state is-online";
    } else {
      app.setText("serialFeedback", "Desconectado", "");
      feedback.className = "serial-connection-state is-offline";
    }

    if (!snapshot.history.length) {
      addItem(wrap, "Nenhum comando enviado nesta sessao.", "");
    } else {
      for (index = 0; index < snapshot.history.length && index < 24; index += 1) {
        var entry = snapshot.history[index];
        addItem(wrap, entry.command + " -> " + app.text(entry.response, "(sem resposta)"), entry.time);
      }
    }

    app.byId("serialRawSend").disabled = !snapshot.connected;
    app.byId("serialRawInput").disabled = !snapshot.connected;
  };

  function addItem(wrap, title, meta) {
    var item = document.createElement("div");
    var line = document.createElement("div");
    item.className = "serial-line";
    line.className = "serial-line-main";
    line.appendChild(document.createTextNode(title));
    item.appendChild(line);
    if (meta) {
      var small = document.createElement("small");
      small.className = "serial-line-time";
      small.appendChild(document.createTextNode(meta));
      item.appendChild(small);
    }
    wrap.appendChild(item);
  }

  window.BRWheelApp.registerTab("serial", module);
}());
