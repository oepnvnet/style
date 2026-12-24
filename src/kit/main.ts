import { mount } from "svelte";
import "../lib/grund.css";
import "./kit.css";
import App from "./App.svelte";

mount(App, { target: document.getElementById("seite")! });
