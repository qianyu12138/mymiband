(function () {
  var app = __$$hmAppManager$$__.currentApp;
  app.current.module = DeviceRuntimeCore.WatchFace({
    onInit: function () {
      hmUI.createWidget(hmUI.widget.IMG, {
        x: 0,
        y: 0,
        src: 'images/boot.rgb.png'
      });
    },
    build: function () {},
    onDestroy: function () {}
  });
})();
