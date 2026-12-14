import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { navigationUrl } from "../src/features/travel/WorkerNavigationPanel";
import { ArrivalAction } from "../src/features/travel/ArrivalAction";
jest.mock("@expo/vector-icons", () => ({ Ionicons: "Ionicons" }));
it("opens exact destination in motorcycle mode rather than bicycle or car", () => {
  expect(navigationUrl({ latitude: 10.8, longitude: 106.7 })).toContain(
    "destination=10.8,106.7&travelmode=two-wheeler",
  );
  expect(navigationUrl({ latitude: 10.8, longitude: 106.7 }, "CAR")).toContain(
    "travelmode=driving",
  );
  expect(navigationUrl(null)).toBeNull();
});
it("requires an explicit reason when GPS cannot confirm proximity", () => {
  const arrived = jest.fn();
  const ui = render(
    <ArrivalAction order={{ lat: 10.8, lng: 106.7 }} onArrived={arrived} />,
  );
  fireEvent.press(ui.getByText("ĐÃ ĐẾN NƠI"));
  fireEvent.press(ui.getByText("Xác nhận đến nơi"));
  expect(arrived).not.toHaveBeenCalled();
  fireEvent.changeText(
    ui.getByLabelText("Lý do xác nhận đến nơi"),
    "Khách đón ở đầu hẻm",
  );
  fireEvent.press(ui.getByText("Xác nhận đến nơi"));
  expect(arrived).toHaveBeenCalledWith(
    "[ARRIVAL_OVERRIDE] Khách đón ở đầu hẻm",
  );
});
