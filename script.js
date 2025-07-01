let uploadedBackground = null;

document.getElementById("bgUpload").addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (evt) {
    uploadedBackground = evt.target.result;
  };
  reader.readAsDataURL(file);
});

function formatNames(nameArray) {
  return nameArray
    .map((line) => {
      line = line.trim().replace(/^"+|"+$/g, "");

      if (line.startsWith("故")) {
        return `<span class="deceased">${line.replace(/^故/, "已故 ")}</span>`;
      }

      if (line.endsWith("众生")) {
        return `<span class="deceased">${line}</span>`;
      }

      return line;
    })
    .join("<br>")
    .trim();
}

function generate() {
  const input = document.getElementById("input").value.trim();
  const output = document.getElementById("output");
  output.innerHTML = "";

  if (!uploadedBackground) {
    alert("Please upload a background image first!");
    return;
  }

  const nameBlocks = [];
  const lines = input.split(/\r?\n/);
  let currentLabel = null;
  let currentNames = [];

  lines.forEach((line) => {
    const tabIndex = line.indexOf("\t");
    if (tabIndex !== -1) {
      if (currentLabel) {
        nameBlocks.push({
          label: currentLabel,
          names: formatNames(currentNames),
        });
      }

      currentLabel = line
        .substring(0, tabIndex)
        .replace(/^"+|"+$/g, "")
        .trim();
      const name = line
        .substring(tabIndex + 1)
        .replace(/^"+|"+$/g, "")
        .trim();
      currentNames = [name];
    } else if (currentLabel) {
      currentNames.push(line.replace(/^"+|"+$/g, "").trim());
    }
  });

  if (currentLabel) {
    nameBlocks.push({
      label: currentLabel,
      names: formatNames(currentNames),
    });
  }

  const perPage = 9;
  let count = 0;

  for (let i = 0; i < nameBlocks.length; i += perPage) {
    const container = document.createElement("div");
    container.className = "container";

    const page = document.createElement("div");
    page.className = "page regular";
    page.style.backgroundImage = `url('${uploadedBackground}')`;
    page.style.display = "grid";
    page.style.gridTemplateColumns = "repeat(3, 1fr)";
    page.style.gridTemplateRows = "repeat(3, 1fr)";
    page.style.gap = "40px";
    page.style.padding = "150px";

    nameBlocks.slice(i, i + perPage).forEach((block, index) => {
      const entry = document.createElement("div");
      entry.className = "entry";

      const rowNumber = Math.floor(index / 3) + 1;
      entry.classList.add(`row-${rowNumber}`);

      const nameDiv = document.createElement("div");
      nameDiv.className = "name";
      nameDiv.innerHTML = block.names;

      const plainText = nameDiv.textContent.trim();
      const lineCount = (block.names.match(/<br>/g) || []).length + 1;
      const containsChinese = /[\u4e00-\u9fa5]/.test(plainText);
      let fontSize = 100;

      if (containsChinese) {
        if (lineCount <= 3) {
          fontSize = 80;
        } else if (lineCount <= 5) {
          fontSize = 60;
        } else if (lineCount <= 7) {
          fontSize = 55;
        } else if (lineCount <= 9) {
          fontSize = 50;
        } else if (lineCount <= 11) {
          fontSize = 45;
        } else {
          fontSize = 30;
        }
      } else {
        const lines = block.names.split("<br>");
        let maxCharsInLine = 0;

        lines.forEach((line) => {
          const charCount = line.replace(/<[^>]*>/g, "").trim().length;
          if (charCount > maxCharsInLine) {
            maxCharsInLine = charCount;
          }
        });

        if (maxCharsInLine <= 20) {
          fontSize = 60;
        } else if (maxCharsInLine <= 30) {
          fontSize = 50;
        } else if (maxCharsInLine <= 40) {
          fontSize = 40;
        } else if (maxCharsInLine <= 50) {
          fontSize = 30;
        } else {
          fontSize = 20;
        }
      }

      nameDiv.style.fontSize = `${fontSize}px`;

      const numberDiv = document.createElement("div");
      numberDiv.className = "number";
      numberDiv.textContent = block.label;

      entry.appendChild(nameDiv);
      entry.appendChild(numberDiv);
      page.appendChild(entry);
    });

    container.appendChild(page);
    output.appendChild(container);
  }
  output.querySelectorAll(".name").forEach((nameDiv) => {
    let fontSize = parseInt(nameDiv.style.fontSize || 48);
    const minFontSize = 24;

    const parent = nameDiv.parentElement;
    const maxHeight = parent.clientHeight * 0.7;

    while (nameDiv.scrollHeight > maxHeight && fontSize > minFontSize) {
      fontSize -= 2;
      nameDiv.style.fontSize = `${fontSize}px`;
    }
  });

  output.scrollIntoView({ behavior: "smooth" });
}

async function exportToPDF() {
  const { jsPDF } = window.jspdf;
  const pages = document.querySelectorAll(".page");
  const pdf = new jsPDF("p", "pt", [2480, 3508]);

  pages.forEach((page) => {
    page.style.transform = "none";
    page.style.transformOrigin = "initial";
  });

  await document.fonts.ready;
  await new Promise((resolve) => setTimeout(resolve, 500));

  for (let i = 0; i < pages.length; i++) {
    const canvas = await html2canvas(pages[i], {
      scale: 3,
      useCORS: true,
      allowTaint: true,
      logging: false,
    });

    const imgData = canvas.toDataURL("image/jpeg", 1.0);

    if (i > 0) pdf.addPage();
    pdf.addImage(imgData, "JPEG", 0, 0, 2480, 3508);
  }

  pages.forEach((page) => {
    page.style.transform = "scale(0.25)";
    page.style.transformOrigin = "top center";
  });

  pdf.save("Lamp_Offering.pdf");
}
