# Dockerfile (Ana dizin)
FROM nginx:alpine

# Nginx varsayılan yapılandırma dosyasını sil
RUN rm /etc/nginx/conf.d/default.conf

# Özel Nginx yapılandırmamızı kopyala
COPY nginx.conf /etc/nginx/conf.d/

# Frontend dosyalarını Nginx'in sunacağı dizine kopyala
COPY index.html /usr/share/nginx/html/

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]