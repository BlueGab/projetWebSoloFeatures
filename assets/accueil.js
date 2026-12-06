let map = new ol.Map({
  target: "carte",
  view: new ol.View({
    center: ol.proj.fromLonLat([2.35, 48.85]),
    zoom: 13,
  }),
  layers: [
    new ol.layer.Tile({
      source: new ol.source.XYZ({
        url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }),
    }),
  ],
});

let myItems = new ol.layer.Group({
  name: "items",
  layers: [],
});
let myMarkers = new ol.layer.Group({
  name: "markers",
  layers: [],
});
let myCroix = new ol.layer.Group({
  name: "croix",
  layers: [],
});
let myLines = new ol.layer.Group({
  name: "lines",
  layers: [],
});
map.addLayer(myItems);
map.addLayer(myMarkers);
map.addLayer(myCroix);
map.addLayer(myLines);

let gestion_item = Vue.createApp({
  data() {
    return {
      inventaire: [],
      initialisation: false,
      selectedIndex: null,
      selectedItem: null,
    };
  },

  methods: {
    plot_item() {
      if (!this.initialisation) {
        fetch("/api/objets")
          .then(function (resultHTTP) {
            return resultHTTP.json();
          })
          .then(function (results) {
            results.forEach((result) => {
              let position = [result.lat, result.long];
              let maFeature = new ol.Feature(
                new ol.geom.Point(ol.proj.fromLonLat(position)),
              );
              maFeature.set("jason", result);
              let marker = new ol.layer.Vector({
                source: new ol.source.Vector({
                  features: [maFeature],
                }),
                style: new ol.style.Style({
                  image: new ol.style.Icon({
                    src: result.path,
                    anchor: [0.5, 0.5],
                    scale: 0.2,
                  }),
                }),
                minZoom: 15,
              });
              myItems.getLayers().push(marker);
            });
          });
        this.initialisation = true;
      }
    },

    unplot_item(feature) {
      myItems
        .getLayers()
        .getArray()
        .forEach(function (layer) {
          if (layer.getSource().getFeatures()[0] == feature) {
            myItems.getLayers().remove(layer);
          }
        });
    },

    placer_dans_inventaire(feature) {
      this.inventaire.push(feature);
      /*console.log(this.inventaire);*/
    },

    get_inventaire() {
      let my_inventaire = this.inventaire.slice();
      if (this.inventaire.length < 4) {
        for (let i = this.inventaire.length; i < 4; i++) {
          my_inventaire.push(null);
        }
      }
      return my_inventaire;
    },

    selectItem(i) {
      if (this.get_inventaire()[i] === null) return; // slot vide : on ignore
      this.selectedIndex = this.selectedIndex === i ? null : i;
      this.selectedItem =
        this.selectedItem === this.inventaire[i].get("jason").nom
          ? null
          : this.inventaire[i].get("jason").nom;
    },
  },
}).mount("#inventaire");

map.on("click", function (evt) {
  map.forEachFeatureAtPixel(evt.pixel, function (feature) {
    let json = feature.get("jason");
    /* Si jamais l'item est récupérable on le place dans l'inventaire */
    if (json != null && json.type == "recuperable") {
      /* On retire le layer */
      gestion_item.unplot_item(feature);
      /* On le place dans l'inventaire */
      gestion_item.placer_dans_inventaire(feature);
    } else if (json != null && json.type == "info") {
      alert("Aie");
    }
  });

  if (gestion_item.selectedItem == "boussole") {
    /* afficher un marker à l'endroit cliqué */
    var coords = ol.proj.toLonLat(evt.coordinate);
    var lat = coords[1];
    var lon = coords[0];
    let styleTxt = new ol.style.Style({
      text: new ol.style.Text({
        text: lat.toFixed(3) + "/" + lon.toFixed(3),
        stroke: new ol.style.Stroke({
          color: "#7beb13",
          width: 4,
        }),
        offsetY: 10,
      }),
    });
    let styleMarker = new ol.style.Style({
      image: new ol.style.Icon({
        src: "images/marker.png",
        scale: 0.1,
        anchor: [0.5, 1],
      }),
    });
    let markers = new ol.layer.Vector({
      source: new ol.source.Vector({
        features: [
          new ol.Feature(new ol.geom.Point(ol.proj.fromLonLat([lon, lat]))),
        ],
      }),
      style: [styleTxt, styleMarker],
    });
    myMarkers.getLayers().clear();
    myMarkers.getLayers().push(markers);
  } else if (gestion_item.selectedItem == "crayon") {
    /* afficher un marker à l'endroit cliqué */
    var coords = ol.proj.toLonLat(evt.coordinate);
    var lat = coords[1];
    var lon = coords[0];

    let styleMarker = new ol.style.Style({
      image: new ol.style.Icon({
        src: "images/croix.png",
        scale: 0.05,
        anchor: [0.5, 0.5],
      }),
    });

    let maFeature = new ol.Feature(
      new ol.geom.Point(ol.proj.fromLonLat([lon, lat])),
    );
    let markers = new ol.layer.Vector({
      source: new ol.source.Vector({
        features: [maFeature],
      }),
      style: [styleMarker],
    });
    markers.setProperties("pos");
    markers.set("pos", [lon, lat]);
    if (myCroix.getLayers().getArray().length == 4) {
      myCroix.getLayers().clear();
      myLines.getLayers().clear();
    }
    myCroix.getLayers().push(markers);
    if (myCroix.getLayers().getArray().length % 2 == 0) {
      let marker1 = myCroix.getLayers().getArray()[
        myCroix.getLayers().getArray().length - 1
      ];
      let marker2 = myCroix.getLayers().getArray()[
        myCroix.getLayers().getArray().length - 2
      ];
      let point1 = marker1.get("pos");
      let point2 = marker2.get("pos");

      let depart = ol.proj.fromLonLat([point1[0], point1[1]]);

      let arrivee = ol.proj.fromLonLat([point2[0], point2[1]]);

      var ligne = new ol.layer.Vector({
        source: new ol.source.Vector({
          features: [new ol.Feature(new ol.geom.LineString([depart, arrivee]))],
        }),
        style: new ol.style.Style({
          stroke: new ol.style.Stroke({ color: "#000000", width: 2 }),
        }),
      });
      myLines.getLayers().push(ligne);
    }
  }
});
