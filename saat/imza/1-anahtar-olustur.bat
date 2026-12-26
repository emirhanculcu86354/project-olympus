@echo off
rem Imza anahtarini ve Huawei'ye yuklenecek istek dosyasini (olympus.csr) olusturur. Bir kez calistirilir.
cd /d "%~dp0"
where java >nul 2>nul || (echo Java bulunamadi. Once Java 17 kur: https://adoptium.net & pause & exit /b 1)
if exist olympus.p12 (echo olympus.p12 zaten var. Uzerine yazilmadi. & pause & exit /b 1)
set /p PW=Anahtar icin en az 8 karakterli bir sifre belirle (harf ve rakam): 
java -jar hap-sign-tool.jar generate-keypair -keyAlias olympus -keyAlg ECC -keySize NIST-P-256 -keystoreFile olympus.p12 -keyPwd %PW% -keystorePwd %PW% || (echo OLMADI & pause & exit /b 1)
java -jar hap-sign-tool.jar generate-csr -keyAlias olympus -keyPwd %PW% -keystoreFile olympus.p12 -keystorePwd %PW% -subject "C=TR,O=Olympus,CN=Olympus Saat" -signAlg SHA256withECDSA -outFile olympus.csr || (echo OLMADI & pause & exit /b 1)
echo.
echo TAMAM. olympus.csr dosyasini Huawei sayfasina yukle. olympus.p12 ve sifreyi kimseyle paylasma.
pause
