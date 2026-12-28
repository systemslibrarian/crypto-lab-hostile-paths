import "./style.css";
import { mount } from "./ui/app";
import { buildPublicHelperPanel } from "./ui/public-helper";
import { mountHostilePathsChallenge } from "./student-challenge";

const root = document.querySelector<HTMLElement>("#main");
if (!root) throw new Error("missing #main");
mount(root);
root.append(buildPublicHelperPanel());

const challenge = document.createElement("section");
challenge.id = "challenge";
root.append(challenge);
mountHostilePathsChallenge(challenge);
