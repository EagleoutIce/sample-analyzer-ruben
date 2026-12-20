library(ggplot2)

data <- read.csv("measurements.csv")

plot(data$time, data$value)
lines(data$time, data$trend)
points(data$time, data$outlier)

p <- ggplot(data, aes(x = time, y = value)) +
  geom_point() +
  geom_line()
ggsave("measurements.png", p)
