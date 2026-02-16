const SERVICE_UUID = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const RX_UUID      = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
const TX_UUID      = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";

let rxChar, txChar, envChart, airChart;
const maxDataPoints = 10;
let labels = [], tempData = [], humData = [], airData = [];

window.onload = () => {
    // Environment Chart with Area Fill
    envChart = new Chart(document.getElementById('envChart'), {
        type: 'line',
        data: { 
            labels, 
            datasets: [
                { 
                    label: 'Temp', 
                    data: tempData, 
                    borderColor: '#ff6384', 
                    backgroundColor: 'rgba(255, 99, 132, 0.2)', // Light Pink Fill
                    fill: true, 
                    tension: 0.3, 
                    pointRadius: 2 
                },
                { 
                    label: 'Hum', 
                    data: humData, 
                    borderColor: '#36a2eb', 
                    backgroundColor: 'rgba(54, 162, 235, 0.2)', // Light Blue Fill
                    fill: true, 
                    tension: 0.3, 
                    pointRadius: 2 
                }
            ]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            scales: { x: { display: false } } 
        }
    });

    // Air Chart (Already has fill, but ensured consistency)
    airChart = new Chart(document.getElementById('airChart'), {
        type: 'line',
        data: { 
            labels, 
            datasets: [{ 
                label: 'Air', 
                data: airData, 
                borderColor: '#4bc0c0', 
                backgroundColor: 'rgba(75, 192, 192, 0.3)', // Teal Area Fill
                fill: true, 
                tension: 0.3 
            }]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            scales: { x: { display: false } } 
        }
    });
};

// ... keep the rest of your updateSafety, connect, and send functions exactly as they were ...
function updateSafety(t, h, a) {
    // CHANGE THESE NUMBERS BELOW:
    const tempLimit = 32;  // Trigger alarm if Temp is over 40°C
    const humLimit  = 80;  // Trigger alarm if Humidity is over 80%
    const airLimit  = 16000; // Trigger alarm if Air Quality value is over 500

    const isDanger = (t > tempLimit || h > humLimit || a > airLimit);
    
    const gLed = document.getElementById('led-green');
    const rLed = document.getElementById('led-red');
    const msg = document.getElementById('alert-msg');

    if (isDanger) {
        gLed.classList.remove('blinking');
        rLed.classList.add('blinking');
        
        // This logic tells the student WHICH sensor triggered the alarm
        if (t > tempLimit) msg.innerText = "DANGER: High Temp!";
        else if (h > humLimit) msg.innerText = "DANGER: High Humidity!";
        else if (a > airLimit) msg.innerText = "DANGER: Smoke Detected!";
        
        msg.classList.add('alert-danger');
    } else {
        gLed.classList.add('blinking');
        rLed.classList.remove('blinking');
        msg.innerText = "Status: Normal";
        msg.classList.remove('alert-danger');
    }
}

document.getElementById('connect').onclick = async () => {
    try {
        const device = await navigator.bluetooth.requestDevice({
            filters: [{ name: 'PicoW_Robot' }],
            optionalServices: [SERVICE_UUID]
        });
        const server = await device.gatt.connect();
        const service = await server.getPrimaryService(SERVICE_UUID);
        rxChar = await service.getCharacteristic(RX_UUID);
        txChar = await service.getCharacteristic(TX_UUID);
        await txChar.startNotifications();

        txChar.addEventListener('characteristicvaluechanged', e => {
            let value = new TextDecoder().decode(e.target.value);
            let parts = value.split(",");
            let nT, nH, nA;

            parts.forEach(p => {
                if(p.startsWith("T:")) { nT = p.substring(2); document.getElementById("temp").innerText = nT; }
                if(p.startsWith("H:")) { nH = p.substring(2); document.getElementById("hum").innerText = nH; }
                if(p.startsWith("A:")) { nA = p.substring(2); document.getElementById("air").innerText = nA; }
            });

            const tv = parseFloat(nT), hv = parseFloat(nH), av = parseFloat(nA);
            updateSafety(tv, hv, av);

            labels.push(new Date().toLocaleTimeString());
            tempData.push(tv); humData.push(hv); airData.push(av);

            if (labels.length > maxDataPoints) {
                labels.shift(); tempData.shift(); humData.shift(); airData.shift();
            }
            envChart.update('none'); airChart.update('none');
        });

        document.getElementById('connect').innerText = "CONNECTED";
        document.getElementById('status-dot').classList.add('active');
    } catch (e) { console.log(e); }
};

async function send(cmd) {
    if (rxChar) {
        await rxChar.writeValue(new TextEncoder().encode(cmd));
    }
}