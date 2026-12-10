taskkill /F /FI "WindowTitle eq Tussle WebHost" /T
title Tussle WebHost
set FLASK_APP=app
python -m flask run --host=0.0.0.0 -p 5001