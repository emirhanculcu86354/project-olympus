@echo off
rem Huawei'den inen olympus.cer ve olympus.p7b ile saat dosyasini imzalar.
cd /d "%~dp0"
for %%f in (olympus.p12 olympus.cer olympus.p7b olympus-saat-imzasiz.bin) do if not exist %%f (echo Eksik dosya: %%f & pause & exit /b 1)
set /p PW=Anahtar sifren: 
java -jar hap-sign-tool.jar sign-app -mode localSign -keyAlias olympus -keyPwd %PW% -keystoreFile olympus.p12 -keystorePwd %PW% -appCertFile olympus.cer -profileFile olympus.p7b -inFile olympus-saat-imzasiz.bin -inForm bin -signAlg SHA256withECDSA -outFile Olympus-Saat.bin || (echo OLMADI & pause & exit /b 1)
echo.
echo TAMAM. Olympus-Saat.bin saate yuklenmeye hazir.
pause
