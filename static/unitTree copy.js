class Button {
    constructor(x, y, width, height, color, text, func, ...parameters) {
        this.x = x;
        this.y = y;
        this.height = height;
        this.width = width;
        this.color = color;
        this.text = text;
        this.func = func;
        this.parameters = parameters;
    }

    addImage(img) {
        this.img = img;
    }

    render() {
        context.fillStyle = this.color;
        context.fillRect(this.x, this.y, this.width, this.height);
        let fontSize = this.height - 2
        if (this.hasOwnProperty('fontSize')) {
            fontSize = this.fontSize
        }
        context.font = fontSize + "px Arial";
        context.fillStyle = this.textColor || "white";
        context.textAlign = "center";
        context.fillText(this.text, this.x + Math.floor(this.width / 2), this.y + Math.floor((this.height - (this.height-fontSize)/2)*.88));
        if (this.hasOwnProperty('img') && this.img != null) {
            context.drawImage(this.img, this.x, this.y, this.width, this.height);
        }
        if (this.hasOwnProperty('foreground')) {
            context.fillStyle = this.foreground;
            context.fillRect(this.x, this.y, this.width, this.height);
        }
    }

    potentialMouseClick(mouseX, mouseY) {
        if (mouseX >= this.x && mouseX < this.x + this.width && mouseY >= this.y && mouseY < this.y + this.height) {
            this.func(this.parameters)
            return true;
        }
        return false;
    }
    isMouseHovering(mouseX, mouseY) {
        return mouseX >= this.x && mouseX < this.x + this.width && mouseY >= this.y && mouseY < this.y + this.height
    }
}

function httpGetAsync(theUrl, callback) {
    var xmlHttp = new XMLHttpRequest();
    xmlHttp.onreadystatechange = function () {
        if (xmlHttp.readyState == 4 && xmlHttp.status == 200)
            callback(xmlHttp.responseText);
    }
    xmlHttp.open("GET", theUrl, true); // true for asynchronous 
    xmlHttp.send(null);
}

function invertTechImage(imageCanvas) {
    let context = imageCanvas.getContext('2d');
    let im = context.getImageData(0, 0, imageCanvas.width, imageCanvas.height);
    let RR1 = im.data[0]
    let GG1 = im.data[1]
    let BB1 = im.data[2]
    let RR2
    let GG2
    let BB2
    for (var i = 0; i < im.data.length; i += 4) {
        if (
            im.data[i] != RR1 ||
            im.data[i + 1] != GG1 ||
            im.data[i + 2] != BB1
        ) {
            RR2 = im.data[i]
            GG2 = im.data[i + 1]
            BB2 = im.data[i + 2]
            break
        }
    }
    for (var i = 0; i < im.data.length; i += 4) {
        if (
            im.data[i] === RR1 &&
            im.data[i + 1] === GG1 &&
            im.data[i + 2] === BB1
        ) {
            im.data[i] = RR2;
            im.data[i + 1] = GG2;
            im.data[i + 2] = BB2;
        } else if (
            im.data[i] === RR2 &&
            im.data[i + 1] === GG2 &&
            im.data[i + 2] === BB2
        ) {
            im.data[i] = RR1;
            im.data[i + 1] = GG1;
            im.data[i + 2] = BB1;
        }

    }
    context.putImageData(im, 0, 0);
}

function ConvertImageToBlackAndWhite(imageCanvas) {
    let context = imageCanvas.getContext('2d');
    let im = context.getImageData(0, 0, imageCanvas.width, imageCanvas.height);
    for (var i = 0; i < im.data.length; i += 4) {
        let Brightness = (0.299*im.data[i] + 0.587*im.data[i + 1] + 0.114*im.data[i + 2])
        im.data[i] = (Brightness * 5 + im.data[i])/6;
        im.data[i + 1] = (Brightness * 5 + im.data[i + 1])/6;
        im.data[i + 2] = (Brightness * 5 + im.data[i + 2])/6;
    }
    context.putImageData(im, 0, 0);
}

let this_player = "1"

let gameObject = {
    tech: {
        "1":[]
    },
    progress: {
        "1": []
    }
}

//Not a very verstile function: will need to modify if there a major changes to tree layout
function initilizeTechOffsets() {
    let totalHeight = treeHeight["improvements"] + Math.max(treeHeight["recruitment"], treeHeight["armament"], treeHeight["aviation"])
    let totalWidth = Math.max(treeWidth["improvements"], treeWidth["recruitment"]+treeWidth["armament"]+treeWidth["aviation"])

    //Account for 50% gap between techs vertically
    totalHeight *= 1.5

    //To give a 2 space buffer around tech
    totalHeight += 2
    totalWidth += 2
    
    
    // if (stateDataMode != "research") {
    //     flipBoardVariables()
    // }


    const sizeByX = canvas.width/totalWidth
    const sizeByY = canvas.height/totalHeight

    size = Math.floor(Math.min(sizeByX, sizeByY))
    //regulateSquareSize()


    x_offset = (canvas.width - (size*(totalWidth-1)))/2
    y_offset = (canvas.height - (size*(totalHeight-1.5)))/2

    // if (stateDataMode != "research") {
    //     flipBoardVariables()
    // }
}

let TechDB = {}

function GetUnlockedTechs() {
    let techs = []
    for (let t of gameObject.tech[this_player]) {
        for (let t2 of TechDB[t]["unlocks"]) {
            if (!(techs.includes(t2))) {
                techs.push(t2)
            }
        }
    }

    //let starters = ['improvements', 'recruitment', 'armament', 'aviation']
    for (let t of starters) {
        if (!techs.includes(t)) {
            techs.push(t)
        }
    }
    let toRemove = []
    for (let t of gameObject.tech[this_player]) {
        if (TechDB[t].deny != undefined) {
            for (let t2 of TechDB[t].deny) {
                if (techs.includes(t2)) {
                    toRemove.push(t2)
                }
            }
        }
    }
    for (let t of toRemove) {
        const index = techs.indexOf(t)
        techs.splice(index, 1)
    }
    return techs
}

//Tree is the tech that starts the tree, key is current tech, and n is layer of tree
function getTreeSizes(tree, key, n = 0) {
    //currentTechMenu, treeSizes, treeOffsets
    if (TechDB[key]["unlocks"] == []) {
        if (treeSizes[tree].length <= n) {
            while (treeSizes[tree].length <= n) {
                treeSizes[tree].push([])
                treeOffsets[tree].push(0)
            }
        }
        treeSizes[tree][n].append(1)
        return 1
    } else {
        let total = 0
        if (gameObject.tech[this_player].includes(key) || currentTechMenu.includes(key)) {
            for (let subTech of TechDB[key]["unlocks"]) {
                total += getTreeSizes(tree, subTech, n + 1)
            }
        }
        if (total == 0) {
            if (treeSizes[tree].length <= n) {
                while (treeSizes[tree].length <= n) {
                    treeSizes[tree].push([])
                    treeOffsets[tree].push(0)
                }
            }
            total = 1
        }
        treeSizes[tree][n].push(total)
        return total
    }
}

//Tree is the tech that starts the tree, key is current tech, and n is layer of tree
function placeBoxes(tree, key, n = 0) {
    //boxPlacements, treeOffsets
    let noSubtrees = true
    if (gameObject.tech[this_player].includes(key) || currentTechMenu.includes(key)) {
        for (let subTech of TechDB[key]["unlocks"]) {
            noSubtrees = false
            placeBoxes(tree, subTech, n + 1)
        }
    }
    boxPlacements[tree].push([[treeOffsets[tree][n] + treeSizes[tree][n][0] / 2.0 - 0.5, n], key])
    console.log(treeOffsets[tree][n] + treeSizes[tree][n][0] / 2.0 - 0.5, n, key)
    console.log(treeOffsets[tree])
    console.log(treeSizes[tree])
    treeOffsets[tree][n] += treeSizes[tree][n][0]
    if (noSubtrees) {
        for (let i = n + 1; i < treeSizes[tree].length; i++) {
            treeOffsets[tree][i] += treeSizes[tree][n][0]
        }
    }
    treeSizes[tree][n].shift() //Look right here to for fixing
    console.log(treeOffsets[tree])
    console.log(treeSizes[tree])
}

function drawLinesHelper(key, d, treeXOffset, treeYOffset) {
    let extraX = -2
    let extraY = -2
    if (gameObject.tech[this_player].includes(key) || currentTechMenu.includes(key)) {
        for (let subTech of TechDB[key]["unlocks"]) {
            drawLinesHelper(subTech, d, treeXOffset, treeYOffset)
        }
        for (let subTech of TechDB[key]["unlocks"]) {
            let x1 = d[key][0][0] + treeXOffset
            let y1 = d[key][0][1] + treeYOffset
            let x2 = d[subTech][0][0] + treeXOffset
            let y2 = d[subTech][0][1] + treeYOffset
            let ColorOfLine = "#FFFFFF"

            context.strokeStyle = ColorOfLine;
            context.lineWidth = techSize / 8;

            context.beginPath();
            context.moveTo(
                Math.floor((x1 + 0.5) * (techSize + 1) + 1 + extraX + x_offset),
                Math.floor((y1*mult + 0.5) * (techSize + 1) + 1 + extraY + y_offset),
            );
            context.lineTo(
                Math.floor((x2 + 0.5) * (techSize + 1) + 1 + extraX + x_offset),
                Math.floor((y2*mult + 0.5) * (techSize + 1) + 1 + extraY + y_offset),
            );
            context.stroke();
            d[subTech].shift();
        }
    }
}

function drawLines(tree, treeXOffset, treeYOffset) {
    d = {}
    for (let key of boxPlacements[tree]) {
        if (!(key[1] in d)) {
            d[key[1]] = []
        }
        d[key[1]].push(key[0])
    }
    drawLinesHelper(tree, d, treeXOffset, treeYOffset)
}

//Writes text as a dictionary (from stackoverflow)
function wrapText(context, text, x, y, maxWidth, fontSize, fontFace, italicsBold = ""){
    var words = text.split(' ');
    var line = '';
    var lineHeight=fontSize;
  
    context.font = italicsBold + " " + fontSize + "px " + fontFace;
  
    for(var n = 0; n < words.length; n++) {
      var testLine = line + words[n] + ' ';
      var metrics = context.measureText(testLine);
      var testWidth = metrics.width;
      if(testWidth > maxWidth) {
        context.fillText(line, x, y);
        line = words[n] + ' ';
        y += lineHeight;
      }
      else {
        line = testLine;
      }
    }
    context.fillText(line, x, y);
    return(y);
}

//Capitalizes each word in a string (from stackoverflow)
function titleCase(str) {
    var splitStr = str.toLowerCase().split(' ');
    for (var i = 0; i < splitStr.length; i++) {
        if (splitStr[i] == "ii" || splitStr[i] == "iii" || splitStr[i] == "iv") {
            splitStr[i] = splitStr[i].toUpperCase();
        } else {
            splitStr[i] = splitStr[i].charAt(0).toUpperCase() + splitStr[i].substring(1);   
        }
    }
    return splitStr.join(' '); 
}

//Generates a description for a tech
function techTextGenerator(tech) {
    if (TechDB[tech].text != undefined) {
        return TechDB[tech].text;
    }
    let text = ""
    for (let ability of TechDB[tech].ability) {
        if (ability[0] == "unlock build") {
            text += "Unlocks the "+titleCase(ability[2])+" at the "+titleCase(ability[1])+". "
        }else if (ability[0] == "lose build") {
            text += "Removes the "+titleCase(ability[2])+" from the "+titleCase(ability[1])+". "
        } else if (ability[0] == "stat") {
            text += "Increases the "+titleCase(ability[1])+"'s "+ability[2]+" by "+ability[3]+". "
        } else if (ability[0] == "typeStat") {
            text += "Increases all "+ability[1]+"s' "+ability[2]+" by "+ability[3]+". "
        } else if (ability[0] == "gain ability") {
            text += "Gives the "+titleCase(ability[1])+" "+titleCase(ability[2])
            if (ability[3] != 0) {
                text += " "+ability[3]
            }
            text += ". "
        } else if (ability[0] == "typeAbility") {
            text += "Gives all "+ability[1]+"s "+titleCase(ability[2])
            if (ability[3] != 0) {
                text += " "+ability[3]
            }
            text += ". "
        }

    }
    if (text == "") {
        text = "A stepping stone for more techs."
    }
    return text
}

//For back research button
function back_research() {
    popupTech = null
    // defaultButtonMenu()
    redrawResearch = true
    drawBoard()
}

//Draws a popup box describing a tech
//DONT NEED
function techPopupBox(tech) {
    popupTech = tech
    // defaultButtonMenu()

    let boxWidth = canvas.width * .3
    let boxHeight = boxWidth * .5

    let boxXoffset = Math.floor((canvas.width - boxWidth) / 2)
    let boxYoffset = Math.floor((canvas.height - boxHeight) / 2)

    if (canvas.height > canvas.width) {
        boxWidth = Math.floor(canvas.width * 0.9)
        boxXoffset = Math.floor(canvas.width * 0.05)

        boxHeight = Math.floor(canvas.height * 0.33)
        boxYoffset = Math.floor(canvas.height * 0.33)
    }

    context.fillStyle = "#222"
    context.fillRect(boxXoffset, boxYoffset, boxWidth, boxHeight);

    //Time text
    context.font = (boxHeight*.08) + "px Arial";
    context.textAlign = "right";
    context.fillStyle = "white";
    let n = 0
    if (gameObject.tech[this_player].includes(tech)) {
        n = TechDB[tech].time
    } else if (tech in gameObject.progress[this_player]) {
        n = gameObject.progress[this_player][tech]
    }
    context.fillText(n+"/"+TechDB[tech].time, boxXoffset+boxWidth*.98, boxYoffset+boxHeight*.10);

    //Tech energy cost
    context.fillText(TechDB[tech].cost + " Energy", boxXoffset+boxWidth*.98, boxYoffset+boxHeight*.18);
    let costTextSize = context.measureText(TechDB[tech].cost + " Energy").width + boxWidth*.04

    //Tech Title
    let fontSize = boxHeight*.15
    context.font = fontSize + "px Arial";
    context.textAlign = "left";
    context.fillStyle = "white";
    //context.fillText(titleCase(tech), boxXoffset+boxWidth*.02, boxYoffset+boxHeight*.17);
    console.log("here", context.measureText(titleCase(tech)).width,boxWidth,boxWidth - (boxWidth*.02 + costTextSize))
    if (context.measureText(titleCase(tech)).width> boxWidth - (boxWidth*.02 + costTextSize)) {
        console.log("too big")
        let CurrentSize = context.measureText(titleCase(tech)).width
        let TargetSize = boxWidth - (boxWidth*.02 + costTextSize)
        fontSize = fontSize * TargetSize/CurrentSize
        context.font = fontSize + "px Arial";
    }
    context.fillText(titleCase(tech), boxXoffset+boxWidth*.02, boxYoffset+fontSize+(boxHeight*.15-fontSize)/3+boxHeight*.02);


    let image = currentTechImages[tech]
    // if (!checkTechIfAffordable(tech) && !gameObject.tech[this_player].includes(tech)) {
    //     image = currentTechImagesBW[tech]
    // }
    context.imageSmoothingEnabled = false;
    context.drawImage(image, Math.floor(boxXoffset+boxWidth*.02), Math.floor(boxYoffset+boxHeight*.3), boxHeight*.3, boxHeight*.3);
    
    //Show Unlock Images
    let numberOfSubtechs = Math.max(TechDB[tech].unlocks.length, 3)
    let i = 0
    for (let subTech of TechDB[tech].unlocks) {
        let xPos = Math.floor(boxXoffset+boxWidth*.02 + i * boxHeight*.3/numberOfSubtechs)
        let yPos = Math.floor(boxYoffset+boxHeight*.31 + boxHeight*.3)
        let image = currentTechImages[subTech]
        // if (!checkTechIfAffordable(subTech) && !gameObject.tech[this_player].includes(subTech)) {
        //     image = currentTechImagesBW[subTech]
        // }
        if (image == undefined) {
            image = currentTechImages["question"]
            context.drawImage(image, xPos, yPos, boxHeight*.3/numberOfSubtechs, boxHeight*.3/numberOfSubtechs);
            //context.fillStyle = "#333"
            //context.fillRect(xPos, yPos, boxHeight*.3/numberOfSubtechs, boxHeight*.3/numberOfSubtechs);
        } else {
            context.drawImage(image, xPos, yPos, boxHeight*.3/numberOfSubtechs, boxHeight*.3/numberOfSubtechs);
        }
        i += 1
    }

    //Show deny images
    if (TechDB[tech].deny != undefined) {
        numberOfSubtechs2 = Math.max(TechDB[tech].deny.length, 3)
        i = 0
        for (let subTech of TechDB[tech].deny) {
            let xPos = Math.floor(boxXoffset+boxWidth*.02 + i * boxHeight*.3/numberOfSubtechs2)
            let yPos = Math.floor(boxYoffset+boxHeight*.31 + boxHeight*.3 + boxHeight*.3/numberOfSubtechs)
            let image = currentTechImagesInverted[subTech]
            // if (!checkTechIfAffordable(subTech) && !gameObject.tech[this_player].includes(subTech)) {
            //     image = currentTechImagesBWInverted[subTech]
            // }
            if (image == undefined) {
                image = currentTechImages["question"]
                context.drawImage(image, xPos, yPos, boxHeight*.3/numberOfSubtechs2, boxHeight*.3/numberOfSubtechs2);
                context.fillStyle = "#0009"
                context.fillRect(xPos, yPos, boxHeight*.3/numberOfSubtechs2, boxHeight*.3/numberOfSubtechs2);
            } else {
                context.drawImage(image, xPos, yPos, boxHeight*.3/numberOfSubtechs2, boxHeight*.3/numberOfSubtechs2);
                context.fillStyle = "#0009"
                context.fillRect(xPos, yPos, boxHeight*.3/numberOfSubtechs2, boxHeight*.3/numberOfSubtechs2);
            }
            i += 1
        }
    }

    //Paragraph
    context.fillStyle = "white"
    context.textAlign = "left";
    let endOfParagraph = wrapText(context,techTextGenerator(tech), boxXoffset+boxWidth*.04 + boxHeight*.3, boxYoffset+boxHeight*.33, boxWidth*.96 - boxHeight*.3, boxHeight*.10, "Arial");
    
    

    //Flavor
    if (TechDB[tech].quote != undefined) {
        context.fillStyle = "#CCC"
        context.textAlign = "right";
        let y = endOfParagraph + boxHeight*.15
        wrapText(context,TechDB[tech].quote, boxXoffset+boxWidth*.96, y, boxWidth*.96 - 2*boxHeight*.3, boxHeight*.06, "Arial", "italic");
    }
    
    context.font = (boxHeight*.15) + "px Arial";

    //"Research" button
    // if (!gameObject.tech[this_player].includes(tech) && currentTechMenu.includes(tech)) {
    //     let buttonAction = function(){}//researchButtonClicked
    //     let buttonColor = "#1090FF"
    //     // if (selected.state == "research" && selected.stateData == tech) {
    //     //     buttonColor = "#10DD30"
    //     // } else if (!checkTechIfAffordable(tech) && !gameObject.tech[this_player].includes(tech)) {
    //     //     buttonColor = "#FF6060"
    //     //     buttonAction = function(){}
    //     // }

    //     let buttonwidth = context.measureText("Research").width;
    //     let researchButton = new Button(boxXoffset+boxWidth - buttonwidth * 1.2 - boxWidth*.02, boxYoffset+boxHeight - boxHeight*.15 - boxHeight*.02, buttonwidth * 1.2, boxHeight*.15, buttonColor, "Research", buttonAction);
    //     researchButton.name = tech
    //     researchButton.parameters = researchButton
    //     ButtonCollection["research"] = researchButton
    //     researchButton.render()
    // }

    //"Back" button
}

//Loads question mark image if not already loaded
function checkForQuestionMarkImage() {
    let t = "question"
    if (!(t in currentTechImages)) {
        currentTechImages[t] = null
        let img = new Image(20, 20);
        console.log("requesting image " + t);
        img.src = '/static/techAssets/' + t.replaceAll(" ", "_") + '.png';

        img.onload = function () {
            img.setAttribute('crossOrigin', '');
            img.crossOrigin = "Anonymous";
            currentTechImages[t] = img;

            console.log("recieved image " + t);
        }
    }
}

let currentTechMenu = []
let currentTechImages = {}
let currentTechImagesInverted = {}
let currentTechImagesBW = {}
let currentTechImagesBWInverted = {}//Yes I know, its two effects on the same image
let currentTechButtons = {}
let currentlyResearch = false
let redrawResearch = false
let PrevTechHover = null
let CurrentTechHover = null
let knownTechHover = null
let popupTech = null
let treeSizes = {}
let treeOffsets = {}
let boxPlacements = {}
let treeWidth = {}
let treeHeight = {}
let techSize = 60
let mult = 1.5
let size = 20

let x_offset = 0;
let y_offset = 0;
let startX_offset;
let startY_offset;
let true_startX;
let true_startY;
let true_startX_offset;
let true_startY_offset;


let is_dragging = false;
let maybe_dragging = false;
let drag_click = false;

const starters = ['improvements','recruitment','armament','aviation']



function organizeTechTrees() {
    currentTechMenu = GetUnlockedTechs()
    treeSizes = {}
    treeOffsets = {}
    boxPlacements = {}  
        boxPlacements = {}  
    boxPlacements = {}  
    treeWidth = {}
    treeHeight = {}
    for (let tech of starters) {
        treeSizes[tech] = [] //initilize each tree
        treeOffsets[tech] = [] //initilize each tree
        boxPlacements[tech] = [] //initilize each tree
        getTreeSizes(tech, tech)
        treeWidth[tech] = treeSizes[tech][0][0]
        placeBoxes(tech,tech)
        treeHeight[tech] = treeSizes[tech].length
        
    }

    console.log("_______")
    console.log(boxPlacements)
    console.log(treeSizes)
    console.log(treeOffsets)
}

function clearBoard() {
    context.clearRect(0, 0, canvas.width, canvas.height);
}

function researchMenu() {
    //let techs = GetUnlockedTechs()
    //if (techs == currentTechMenu && currentlyResearch && knownTechHover == CurrentTechHover) {
    if (currentlyResearch && knownTechHover == CurrentTechHover && !redrawResearch) {
    
        console.log("it passed")
        return
    }
    knownTechHover = CurrentTechHover
    currentlyResearch = true
    //currentTechMenu = techs


    if (redrawResearch == false) {
        checkForQuestionMarkImage()
        organizeTechTrees()
        //effectiveResources = getEffectiveResources(selected)
    }
    redrawResearch = false
    //let size = Math.floor(techSize)
    techSize = size

    //currentTechButtons = {}
    currentTechButtons = []
    /*
    let w = Math.ceil(Math.sqrt(techs.length))
    if (w == 0) {
        w = 1
    }
    */
    clearBoard()

    context.fillStyle = "#101010";
    context.fillRect(x_offset, y_offset, gameObject.width*size,  gameObject.height*size);
    //context.fillRect(0, 0, canvas.width, canvas.height);

    let maybeDeny = []
    if (CurrentTechHover != null) {

        maybeDeny = TechDB[CurrentTechHover].deny || []
    }

    let treeXOffset = 0
    let treeYOffset = 0

    let extraX = 0
    let extraY = 0    

    context.imageSmoothingEnabled = false;

    let j = 0
    for (let key in boxPlacements) {
        if (j == 1) {
            console.log("end of row 1")
            treeXOffset = 0
            let k = 0
            for (let key2 in treeWidth) { //Add up two layers of trees. [0] is the top layer, [1] is the bottom layer
                if (k==0) {
                    treeYOffset = Math.max(treeYOffset, treeHeight[key2])
                } else {
                    break
                }
                k += 1
            }
        }

        drawLines(key, treeXOffset, treeYOffset)
        
        for (let techPlacement of boxPlacements[key]) {
            let t = techPlacement[1]
            let x = techPlacement[0][0] + treeXOffset
            let y = techPlacement[0][1] + treeYOffset

            const xPos = x*(techSize+1)-1+extraX+x_offset
            const yPos = y*(Math.floor(mult*techSize)+1)-1+extraY+y_offset

            if (!(t in currentTechImages)) {
                currentTechImages[t] = null
                let img = new Image(20, 20);
                console.log("requesting image " + t);
                img.src = '/static/techAssets/' + t.replaceAll(" ", "_") + '.png';

                img.onload = function () {
                    img.setAttribute('crossOrigin', '');
                    img.crossOrigin = "Anonymous";
                    currentTechImages[t] = img;

                    console.log("recieved image " + t);

                    let techCanvas = document.createElement('canvas');
                    techCanvas.setAttribute('width', 20);
                    techCanvas.setAttribute('height', 20);
                    let ctx = techCanvas.getContext('2d');
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(img, 0, 0, 20, 20);
                    invertTechImage(techCanvas)
                    currentTechImagesInverted[t] = ctx.canvas;

                    if (!gameObject.tech[this_player].includes(t)) { //Save a little bit of memory since we don't need to save images since they will always be colorful
                        let techCanvas2 = document.createElement('canvas');
                        techCanvas2.setAttribute('width', 20);
                        techCanvas2.setAttribute('height', 20);
                        let ctx2 = techCanvas2.getContext('2d');
                        ctx2.imageSmoothingEnabled = false;
                        ctx2.drawImage(img, 0, 0, 20, 20);
                        ConvertImageToBlackAndWhite(techCanvas2)
                        currentTechImagesBW[t] = ctx2.canvas; //For when you can't afford the tech

                        let techCanvas3 = document.createElement('canvas');
                        techCanvas3.setAttribute('width', 20);
                        techCanvas3.setAttribute('height', 20);
                        let ctx3 = techCanvas3.getContext('2d');
                        ctx3.imageSmoothingEnabled = false;
                        ctx3.drawImage(img, 0, 0, 20, 20);
                        ConvertImageToBlackAndWhite(techCanvas3)
                        invertTechImage(techCanvas3)
                        currentTechImagesBWInverted[t] = ctx3.canvas; //For when you can't afford the tech AND its being hovered
                    }
                }
            }

            if (gameObject.tech[this_player].includes(t)) {
                context.fillStyle = "#FFFFFF";
                context.fillRect(xPos-techSize*0.04, yPos-techSize*0.04, techSize*1.08, techSize*1.08);
            }
            
            
            let button = new Button(xPos, yPos, techSize, techSize, "#555555", "", null);
            //let button = new Button(xPos, yPos, techSize, techSize, "#555555", "", researchButtonClicked);
            button.name = t
            button.parameters = button.name
            if (t in currentTechImages && currentTechImages[t] != null) {
                
                if (false && !checkTechIfAffordable(t) && !gameObject.tech[this_player].includes(t)) {
                    if (t == CurrentTechHover) {
                        button.img = currentTechImagesBWInverted[t]
                    } else {
                        button.img = currentTechImagesBW[t]
                    }
                } else {
                    if (t == CurrentTechHover) {
                        button.img = currentTechImagesInverted[t]
                    } else {
                        button.img = currentTechImages[t]
                    }
                }
            }
            if (!currentTechMenu.includes(t)) {
                button.foreground = "#00000088"
            } else if (maybeDeny.includes(t)) {
                button.foreground = "#000000BB"
            }

            //currentTechButtons[t] = button
            currentTechButtons.push(button)
            button.render()

            if (TechDB[t]['time'] > 1 && !gameObject.tech[this_player].includes(t)) {
                let n = TechDB[t]['time'] 
                if (t in gameObject.progress[this_player]) {
                    n -= gameObject.progress[this_player][t]
                }
                if (n>1) {
                    context.font = (size/3) + "px Arial";
                    context.textAlign = "right";
                    context.fillStyle = "white";
                    context.fillText(n, xPos+size*.95, yPos+size*.95);
                }
            }

            //context.textAlign = "left";
            //context.font = (size/4) + "px Arial";
            //context.fillStyle = "#00FFFF";
            //context.fillText("20", xPos+size*.05, yPos+size*.95);
        }

        treeXOffset += treeWidth[key]
        j+=1
    }

    if (popupTech != null) {
        techPopupBox(popupTech)
    }

    context.imageSmoothingEnabled = true;
}


function getUnitDB() {
    callback = function (responseText) {
        jsonText = responseText;
        UnitDB = JSON.parse(jsonText)
    }
    httpGetAsync(location.protocol+"//" + window.location.host + "/UnitDB/", callback);
}

function getTechDB() {
    callback = function (responseText) {
        jsonText = responseText;
        TechDB = JSON.parse(jsonText)
        researchMenu()
    }
    httpGetAsync(location.protocol+"//" + window.location.host + "/TechDB/", callback);
}

function regulateSquareSize() {
    let minSize = 500/Math.max(gameObject.width, gameObject.height)
    if (size < minSize) {
        size = minSize
    } else if (size > 100) {
        size = 100
    }
    size = Math.floor(size)
}

let mouse_down = function (event) {
    event.preventDefault();
    console.log(event)

    startX = parseInt(event.clientX);
    startY = parseInt(event.clientY);
    startX_offset = x_offset;
    startY_offset = y_offset;


    maybe_dragging = true;
    //is_dragging = true;
    return;
}

let mouse_up = function (event) {
    if (!is_dragging) {
        if (maybe_dragging) {
            maybe_dragging = false;
            event.preventDefault();
            //handleClick(parseInt(event.clientX), parseInt(event.clientY))
        }
        return;
    } else {
        let mouseX = parseInt(event.clientX);
        let mouseY = parseInt(event.clientY);
        // if (checkWhatCouldBeClicked(startX,startY) == checkWhatCouldBeClicked(mouseX,mouseY)) {
        //     event.preventDefault();
        //     handleClick(mouseX, mouseY)
        //     is_dragging = false;
        //     return
        // }
    }

    event.preventDefault();
    is_dragging = false;
}

let mouse_out = function (event) {
    if (!is_dragging) {
        return;
    }

    event.preventDefault();
    is_dragging = false;
}

let mouse_move = function (event) {
    if (maybe_dragging) {
        maybe_dragging = false;
        is_dragging = true;
    }
    if (!is_dragging) {
        if (true || stateDataMode == "research") {
            let mouseX = parseInt(event.clientX);
            let mouseY = parseInt(event.clientY);
            for (let btn of currentTechButtons) {
                if (btn.isMouseHovering(mouseX,mouseY)) {
                    //currentTechButtons[CurrentTechHover].img = currentTechImages[CurrentTechHover]
                    CurrentTechHover = btn.name;
                    console.log("current hover", CurrentTechHover)
                    //currentTechButtons[CurrentTechHover].img = currentTechImagesInverted[CurrentTechHover]
                    redrawResearch = true //Used to trigger update for research menu
                    researchMenu();
                    return
                }
            }
            redrawResearch = true
            CurrentTechHover = null;
            
            researchMenu();
        }
        return;
    }

    event.preventDefault();

    let mouseX = parseInt(event.clientX);
    let mouseY = parseInt(event.clientY);

    let dx = mouseX - startX;
    let dy = mouseY - startY;

    x_offset = Math.floor(startX_offset + dx);
    y_offset = Math.floor(startY_offset + dy);

    if (true || stateDataMode == "research") {
        redrawResearch = true //Used to trigger update for research menu
    }
    

    researchMenu();
}

document.addEventListener('DOMContentLoaded', function () {
    getUnitDB()
    getTechDB()

    if (document.querySelector('meta[name="player_id"]')){
        this_player = parseInt(document.querySelector('meta[name="player_id"]').content)
    }
    if (document.querySelector('meta[name="game_id"]')){
        this_game = document.querySelector('meta[name="game_id"]').content
    }

    canvas = document.getElementById("myCanvas");
    context = canvas.getContext('2d');

    
    canvas.onmousedown = mouse_down;
    canvas.onmouseup = mouse_up;
    canvas.onmouseout = mouse_out;
    canvas.onmousemove = mouse_move;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    canvas.addEventListener('wheel', function (event) {

        console.log(event.deltaY);

        let mouseX = parseInt(event.clientX);
        let mouseY = parseInt(event.clientY);

        let xBlocks = (mouseX - x_offset) / size
        let yBlocks = (mouseY - y_offset) / size

        let change = event.deltaY / -50
        size *= 1+(change)/10;
        regulateSquareSize()

        let xProjected = x_offset + size * xBlocks
        let xChange = mouseX - xProjected

        x_offset += xChange
        startX_offset += xChange

        let yProjected = y_offset + size * yBlocks
        let yChange = mouseY - yProjected

        y_offset += yChange
        startY_offset += yChange


        console.log(size);

        //unitImages = {};
        currentlyResearch = false //Used to trigger update for research menu

        researchMenu();

        event.preventDefault();
    }, false);
})