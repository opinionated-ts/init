import { render } from "preact";

import "./styles/global.css";
import { App } from "./App";

const root = document.getElementById("app");

if (!root) {
  throw new Error("Application root not found.");
}

render(<App />, root);
