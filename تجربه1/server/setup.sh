#!/usr/bin/env bash
# AXON 369 server setup script for Raspberry Pi OS (Bookworm).
set -e

cd "$(dirname "$0")"

echo "==> تحديث الحزم..."
sudo apt-get update
sudo apt-get install -y python3-venv python3-pip libatlas-base-dev libjpeg-dev

echo "==> إنشاء بيئة افتراضية..."
python3 -m venv venv --system-site-packages
source venv/bin/activate

echo "==> ترقية pip..."
pip install --upgrade pip wheel setuptools

echo "==> تثبيت متطلبات Python..."
pip install -r requirements.txt

if [ ! -f .env ]; then
  cp .env.example .env
  echo "==> تم إنشاء .env — حرّره وأضف OPENROUTER_API_KEY"
fi

echo ""
echo "✅ التثبيت اكتمل."
echo "للتشغيل:"
echo "    source venv/bin/activate"
echo "    uvicorn main:app --host 0.0.0.0 --port 8000"
