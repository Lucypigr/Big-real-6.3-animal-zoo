// Three recurring strata per region. Each stamp is a hand-drawn repeating unit.
const samples = [
  [
    [
      "#a76440",
      "M2 9Q4 1 12 4T21 12Q16 18 7 16T2 9M24 7Q33 -1 37 7Q35 16 26 13Z",
    ],
    ["#d59c53", "M-2 2L40 18M-2 9L24 19M13 0L41 10M30 0L41 4"],
    ["#7c5340", "M5 0L9 6L23 9L36 5L40 8M9 6L0 16M23 9L19 20M36 5L33 0"],
  ],
  [
    ["#6e7272", "M2 5L12 1L19 13L7 17ZM22 9L31 2L38 14L26 16Z"],
    ["#bbac91", "M4 5L8 10L10 3M25 15L30 8L35 14M20 4L17 7M1 16L9 14"],
    ["#4b5662", "M0 4L23 2L40 4M0 9L40 8M0 14L23 12L40 14M6 17H32"],
  ],
  [
    [
      "#ac8560",
      "M8 14Q-4 1 10 2Q23 4 8 14L5 5M8 14L12 4M30 16Q16 5 29 4Q42 3 30 16L26 7M30 16L33 7",
    ],
    ["#bc9e65", "M0 6Q10 0 20 6T40 6M0 14Q10 8 20 14T40 14"],
    ["#374744", "M0 4L21 5L40 4M3 10L27 9M15 15L38 14"],
  ],
] as const;
export function stamp(button: HTMLButtonElement, site: number, kind: number) {
  const [color, path] = samples[site][kind];
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = `<svg viewBox="0 0 96 36" width="96" height="36"><rect width="96" height="36" rx="4" fill="${color}"/><g fill="none" stroke="#ffedc4" stroke-width="1.3" opacity=".8">${[-20, 20, 60].map((x) => `<path d="${path}" transform="translate(${x},0)"/><path d="${path}" transform="translate(${x + 12},18)"/>`).join("")}</g></svg>`;
  button.prepend(icon);
  button.classList.add("bedSample");
}
