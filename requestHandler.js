// requestHandler.js
const fs = require('fs');
const path = require('path');
const mariadb = require('./database/connect/mariadb');

// HTML 파일 읽기 (main, orderlist)
let main_view;
try {
    main_view = fs.readFileSync(path.resolve(__dirname, 'main.html'), 'utf-8');
} catch(e) {
    console.error('main.html 읽기 실패:', e);
}

// ------------------- 핸들러 함수 -------------------

// 메인 페이지
function main(response) {
    console.log('main');
    response.writeHead(200, {'Content-Type':'text/html'});
    response.write(main_view);
    response.end();
}

// 주문 내역 페이지
function orderlist(response) {
    mariadb.query("SELECT * FROM orderlist", (err, rows) => {
        if(err){
            console.error(err);
            response.writeHead(500, {'Content-Type':'text/plain'});
            response.write('DB 오류 발생');
            response.end();
            return;
        }

        // 동적 HTML 생성
        let html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Order List</title>
            <style>
                h1 { text-align:center; }
                table { margin: 0 auto; border-collapse: collapse; }
                th, td { border: 1px solid black; padding: 8px; text-align: center; }
                div { text-align: center; margin-bottom: 30px; }
            </style>
        </head>
        <body>
            <h1>Order List</h1>
            <div>
                <a href="/">Go Home</a>
            </div>
            <table>
                <tr>
                    <th>NO</th>
                    <th>Product</th>
                    <th>Order Date</th>
                </tr>
        `;

        rows.forEach((row, index) => {
            html += `
                <tr>
                    <td>${index+1}</td>
                    <td>${row.productId}</td>
                    <td>${row.orderDate}</td>
                </tr>
            `;
        });

        html += `
            </table>
        </body>
        </html>
        `;

        response.writeHead(200, {'Content-Type':'text/html'});
        response.write(html);
        response.end();
    });
}

// 이미지 공통 함수
function sendImage(response, filePath) {
    fs.readFile(filePath, (err, data) => {
        if(err){
            response.writeHead(404, {'Content-Type':'text/plain'});
            response.write('File not found');
        } else {
            response.writeHead(200, {'Content-Type':'image/jpeg'});
            response.write(data);
        }
        response.end();
    });
}

// 개별 이미지 핸들러
function skincare(response) { sendImage(response, path.join(__dirname, 'img', 'skincare.jpg')); }
function facemask(response) { sendImage(response, path.join(__dirname, 'img', 'facemask.jpg')); }
function device(response) { sendImage(response, path.join(__dirname, 'img', 'device.jpg')); }

// CSS 핸들러
function main_css(response) {
    fs.readFile(path.join(__dirname, 'main.css'), 'utf-8', (err, data) => {
        if(err){
            response.writeHead(404, {'Content-Type':'text/plain'});
            response.write('File not found');
        } else {
            response.writeHead(200, {'Content-Type':'text/css'});
            response.write(data);
        }
        response.end();
    });
}

// 주문 처리
function order(response, productId) {
    response.writeHead(200, {'Content-Type':'text/html'});

    mariadb.query(
        "INSERT INTO orderlist VALUES (?, ?);",
        [productId, new Date().toLocaleDateString()],
        (err, rows) => {
            if(err) console.error(err);
            else console.log('Order inserted:', rows);
        }
    );

    response.write('Order completed');
    response.end();
}

// ------------------- 핸들러 매핑 -------------------
let handle = {};
handle['/'] = main;
handle['/orderlist'] = orderlist;
handle['/order'] = order;
handle['/img/skincare.jpg'] = skincare;
handle['/img/facemask.jpg'] = facemask;
handle['/img/device.jpg'] = device;
handle['/main.css'] = main_css;

// favicon 무시
handle['/favicon.ico'] = (response) => {
    response.writeHead(204);
    response.end();
};

// ------------------- 라우팅 -------------------
function route(pathname, handle, response, productId) {
    console.log('pathname : ' + pathname);
    if(typeof handle[pathname] === 'function') {
        handle[pathname](response, productId);
    } else {
        response.writeHead(404, {'Content-Type': 'text/html'});
        response.write('Not Found');
        response.end();
    }
}

// ------------------- 서버 시작 -------------------
const http = require('http');
const url = require('url');

function start(route, handle) {
    function onRequest(request, response) {
        const parsedUrl = url.parse(request.url, true);
        const pathname = parsedUrl.pathname;
        const queryData = parsedUrl.query;

        route(pathname, handle, response, queryData.productId);
    }

    http.createServer(onRequest).listen(7777, () => {
        console.log('Server running at http://localhost:7777/');
    });
}

module.exports = { start, route, handle };
