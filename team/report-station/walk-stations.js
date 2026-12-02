window.walkStations = {
  desk: {
    start: 275,
    views: [
      {
        from: 0, to: 115,
        image: "desk-wall-clear.png",
        crop: [0.08, 0.018, 0.99, 0.9793],
        points: []
      },
      {
        from: 115, to: 205,
        image: "desk-hall-clear.png",
        crop: [0.045, 0, 0.98, 1],
        points: [
          {item: "board", at: [0.49, 0.63], label: "移动公示板"},
          {item: "display", at: [0.74, 0.48], label: "考勤大屏"},
          {item: "reader", at: [0.73, 0.69], label: "闸机通行终端"}
        ]
      },
      {
        from: 205, to: 360,
        image: "desk-curtain-clear.png",
        crop: [0.035, 0.0345, 0.98, 0.9613],
        points: [
          {item: "desk", at: [0.55, 0.84], label: "值班台"}
        ]
      }
    ]
  }
};
